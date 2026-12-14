---
layout: post
title: "How to Test an IDoc Without SAP"
date: 2026-12-14
description: "Send an invoice IDoc to a mock SAP on your own machine, read the status it ends in, and make it fail on purpose. A complete INVOIC02 and a test to copy."
image: /blog/sap_invoices.png
---

You have code that sends IDocs to SAP, and no SAP to send them to. [mock-sap](/mock-sap/) is a stand-in that runs on your machine: it takes the IDoc, gives it a number, and posts it or refuses it. It needs Python and nothing else.

## 1. Start the mock

```bash
pip install mock-sap
mock-sap --port 8000 --no-csrf
```

`--no-csrf` turns off a security token the mock otherwise asks for on every write, as SAP Gateway does. Leave the option out once your client handles the token.

## 2. Send an IDoc

This is a small supplier invoice: four pieces, 1,000.00 net, 190.00 tax. Save it as `invoice.xml`.

**Use it with the mock, and don't copy its amounts or its date into a file for a real SAP system.** mock-sap 0.22.0 reads some of those codes differently from SAP. The differences are listed under the file.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<INVOIC02>
  <IDOC BEGIN="1">
    <EDI_DC40 SEGMENT="1">
      <DIRECT>2</DIRECT>
      <IDOCTYP>INVOIC02</IDOCTYP>
      <MESTYP>INVOIC</MESTYP>
      <SNDPRT>LS</SNDPRT>
      <SNDPRN>EDIGATEWAY</SNDPRN>
    </EDI_DC40>
    <E1EDK01 SEGMENT="1"><CURCY>EUR</CURCY></E1EDK01>
    <E1EDKA1 SEGMENT="1"><PARVW>LF</PARVW><PARTN>1000009</PARTN></E1EDKA1>
    <E1EDK02 SEGMENT="1"><QUALF>009</QUALF><BELNR>INV-2041</BELNR></E1EDK02>
    <E1EDK03 SEGMENT="1"><IDDAT>026</IDDAT><DATUM>20261211</DATUM></E1EDK03>
    <E1EDP01 SEGMENT="1">
      <POSEX>000010</POSEX><MENGE>4</MENGE><MENEE>PCE</MENEE><NETWR>1000.00</NETWR>
      <E1EDP19 SEGMENT="1"><QUALF>002</QUALF><IDTNR>TG11</IDTNR></E1EDP19>
    </E1EDP01>
    <E1EDS01 SEGMENT="1"><SUMID>011</SUMID><SUMME>1000.00</SUMME></E1EDS01>
    <E1EDS01 SEGMENT="1"><SUMID>205</SUMID><SUMME>190.00</SUMME></E1EDS01>
    <E1EDS01 SEGMENT="1"><SUMID>010</SUMID><SUMME>1190.00</SUMME></E1EDS01>
  </IDOC>
</INVOIC02>
```

A code in each segment says what it holds. Two mean the same to the mock and to SAP:

- `E1EDKA1` with `LF` is the supplier. `1000009` is one the mock starts with.
- `E1EDK02` with `009` is the supplier's own invoice number.

The rest don't. This is the mock's reading, and then what SAP's invoice verification does, by [its help page](https://help.sap.com/saphelp_sfin100/helpdata/en/30/6fb6531de6b64ce10000000a174cb4/content.htm):

- **The amount to pay.** The mock takes it from `E1EDS01` with `010`, and reads `011` as the net. SAP takes the gross amount from `011`, and uses `010` only when there is no `011`. It would read this invoice as 1,000.00.
- **The tax.** The mock takes it from `E1EDS01` with `205`. SAP takes it from a segment of its own, `E1EDK04`.
- **The amount of each line.** The mock takes it from `NETWR` in `E1EDP01`. SAP takes it from `E1EDP26` with `003`. It also wants the purchase order each line belongs to, in `E1EDP02` with `001`, or a delivery note number. This file has neither.
- **The invoice date.** The mock takes it from `E1EDK03` with `026`. SAP takes the document date from `012`.

So use the mock to test how your code sends an IDoc and what it does with the answer. Check the amounts and dates against SAP's page, or against an invoice your own system has posted.

```bash
curl -s -H 'Content-Type: application/xml' -H 'Accept: application/json' \
     --data-binary @invoice.xml http://127.0.0.1:8000/sap/bc/idoc
```

The answer, shortened:

```json
{
  "DOCNUM": "1000000000000001",
  "STATUS": "53",
  "STATUS_TEXT": "Application document posted",
  "APPLIED": [{
    "SUPPLIERINVOICE": "5100000001",
    "MESSAGE": "Supplier invoice 5100000001 posted; EUR 1190.00 payable to 1000009"
  }]
}
```

## 3. Read the status, not the HTTP code

Change the total in `E1EDS01` `010` to `1191.00` and send it again. The HTTP code is `201`, the same as before. The status is not:

```json
{
  "DOCNUM": "1000000000000002",
  "STATUS": "51",
  "STATUS_TEXT": "Balance not zero: the total of 1191.00 EUR is not the net of 1000.00 plus the tax of 190.00, which leaves 1.00, so this INVOIC posts nothing (E1EDS01 SUMID 010, 011 and 205; E1EDP01 NETWR)"
}
```

`53` means the document was posted. `51` means SAP has the IDoc and no document came of it. Code that stops at the `201` counts both as a success, and the invoice is never paid.

## 4. Make a good IDoc fail

Often the IDoc is fine and SAP still can't post it, because a period is closed or a record is locked. Ask the mock for that:

```bash
curl -s -X POST http://127.0.0.1:8000/_mock/idoc-posting \
     -H 'Content-Type: application/json' \
     -d '{"mestyp": "INVOIC", "status": "51", "count": 1,
          "message": "Posting period 12 2026 is not open"}'
```

The next invoice ends in `51` with that message, and the one after it posts as usual.

## 5. Put it in a test

Here is a small client, `post_invoice.py`:

```python
import json, urllib.request

SAP = "http://127.0.0.1:8000"

def call(path, body, kind):
    request = urllib.request.Request(SAP + path, body, {
        "Content-Type": kind, "Accept": "application/json"})
    with urllib.request.urlopen(request) as answer:
        return json.load(answer)

def post_invoice(xml):
    receipt = call("/sap/bc/idoc", xml, "application/xml")
    if receipt["STATUS"] != "53":
        raise RuntimeError("IDoc %(DOCNUM)s not posted: %(STATUS_TEXT)s" % receipt)
    return receipt["DOCNUM"]
```

And its tests. Run them with the mock running and `invoice.xml` in the same folder:

```python
import json, unittest
from post_invoice import call, post_invoice

INVOICE = open("invoice.xml", "rb").read()

class PostInvoice(unittest.TestCase):
    def test_posts(self):
        self.assertTrue(post_invoice(INVOICE))

    def test_accepted_but_not_posted_is_an_error(self):
        rule = {"mestyp": "INVOIC", "status": "51", "count": 1,
                "message": "Posting period 12 2026 is not open"}
        call("/_mock/idoc-posting", json.dumps(rule).encode(), "application/json")
        with self.assertRaisesRegex(RuntimeError, "Posting period"):
            post_invoice(INVOICE)

if __name__ == "__main__":
    unittest.main()
```

The second test is the one to keep. Take the status check out of `post_invoice` and it fails.

## What this doesn't test

The mock checks that your code builds an IDoc, sends it and reads the answer. It knows nothing about your SAP system. These still need a real one:

- **What the codes mean.** As above, this mock and SAP read an invoice's amounts and date differently.
- **Your setup:** partner profiles, ports, and any segments or fields your company has added.
- **Your master data:** whether the supplier, the material and the tax code exist.
- **When the status arrives.** The mock posts at once and puts the status in its reply. A real system may take the IDoc now and post it later, with status `64` until then. Your code may have to ask again, or wait for a status message. People look in transaction `WE02`, and reprocess a failed IDoc in `BD87`.

A real `INVOIC02` usually carries more than this one, too. Start from an IDoc your own system has already posted, and cut it down.

For the longer version, with purchase orders and a supplier on the other end, see [Testing SAP-to-EDI Without SAP or a Partner](/blog/2026/09/24/testing-an-sap-to-edi-integration).

*Checked on 14 December 2026 against mock-sap 0.22.0. Corrected the same day: the first version gave the mock's codes for the amounts and the date as if they were SAP's.*
