---
layout: post
title: "An Example pain.008 File, Field by Field"
date: 2026-12-14
description: "A complete pain.008.001.08 file with one SEPA direct debit: what each field is for, how to check it without a bank, and the mistakes that get it refused."
image: /blog/bank_dd_film.png
---

A `pain.008` is the file a company sends its bank to collect money by direct debit. Here is a whole one, for a single SEPA Core collection of 1,500.50 euro. The names, account numbers and bank codes are made up, so you can send it to a test system without touching anybody's money.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<Document xmlns="urn:iso:std:iso:20022:tech:xsd:pain.008.001.08">
  <CstmrDrctDbtInitn>
    <GrpHdr>
      <MsgId>ACME-DD-0001</MsgId>
      <CreDtTm>2026-12-14T09:30:00+01:00</CreDtTm>
      <NbOfTxs>1</NbOfTxs>
      <CtrlSum>1500.50</CtrlSum>
      <InitgPty><Nm>ACME Corporation</Nm></InitgPty>
    </GrpHdr>
    <PmtInf>
      <PmtInfId>ACME-DD-0001-B1</PmtInfId>
      <PmtMtd>DD</PmtMtd>
      <NbOfTxs>1</NbOfTxs>
      <CtrlSum>1500.50</CtrlSum>
      <PmtTpInf>
        <SvcLvl><Cd>SEPA</Cd></SvcLvl>
        <LclInstrm><Cd>CORE</Cd></LclInstrm>
        <SeqTp>RCUR</SeqTp>
      </PmtTpInf>
      <ReqdColltnDt>2026-12-15</ReqdColltnDt>
      <Cdtr><Nm>ACME Corporation</Nm></Cdtr>
      <CdtrAcct><Id><IBAN>NL41MOCK0000000001</IBAN></Id></CdtrAcct>
      <CdtrAgt><FinInstnId><BICFI>MOCKNL2A</BICFI></FinInstnId></CdtrAgt>
      <ChrgBr>SLEV</ChrgBr>
      <CdtrSchmeId>
        <Id><PrvtId><Othr>
          <Id>NL92ZZZ000000000001</Id>
          <SchmeNm><Prtry>SEPA</Prtry></SchmeNm>
        </Othr></PrvtId></Id>
      </CdtrSchmeId>
      <DrctDbtTxInf>
        <PmtId><EndToEndId>DD-2026-1201</EndToEndId></PmtId>
        <InstdAmt Ccy="EUR">1500.50</InstdAmt>
        <DrctDbtTx>
          <MndtRltdInf>
            <MndtId>ACME-MNDT-0004</MndtId>
            <DtOfSgntr>2025-09-08</DtOfSgntr>
          </MndtRltdInf>
        </DrctDbtTx>
        <DbtrAgt><FinInstnId><BICFI>MOCKNL2A</BICFI></FinInstnId></DbtrAgt>
        <Dbtr><Nm>Eurodis Handels GmbH</Nm></Dbtr>
        <DbtrAcct><Id><IBAN>NL57MOCK0000000004</IBAN></Id></DbtrAcct>
        <RmtInf><Ustrd>Subscription 2026-12, contract EUR-5516</Ustrd></RmtInf>
      </DrctDbtTxInf>
    </PmtInf>
  </CstmrDrctDbtInitn>
</Document>
```

## What each part is for

The file has three levels: the file itself, a batch inside it, and the collections inside the batch. This one has one of each.

**The file, `GrpHdr`**

- `MsgId` is your name for the file. Use a new one each time, or the bank may refuse the file as a duplicate.
- `NbOfTxs` and `CtrlSum` are the number of collections and what they add up to. The bank adds them up too.

**The batch, `PmtInf`**

- `PmtMtd` is always `DD`, for direct debit.
- `LclInstrm` is the scheme: `CORE` for collecting from anybody, `B2B` for collecting from businesses only.
- `SeqTp` says where this collection falls: `FRST` the first of a series, `RCUR` a repeat, `FNAL` the last, `OOFF` a one-off.
- `ReqdColltnDt` is the day you want the money collected. It should be a banking day.
- `Cdtr`, `CdtrAcct` and `CdtrAgt` are you, your account and your bank. You are the creditor.
- `ChrgBr` is `SLEV` for SEPA. Each side pays its own bank's charges.
- `CdtrSchmeId` is your creditor identifier, the number that lets you collect at all. It isn't your account number.

**The collection, `DrctDbtTxInf`**

- `EndToEndId` is your reference for this one collection. It comes back in the bank's reports, so make it something you can trace to an invoice.
- `InstdAmt` is the amount and its currency.
- `MndtId` and `DtOfSgntr` are the customer's mandate, their permission to be debited, and the day they signed it.
- `Dbtr`, `DbtrAcct` and `DbtrAgt` are the customer, their account and their bank.
- `RmtInf` is the text for the customer's statement.

## Check it without a bank

[mock-bank](/mock-bank/) reads this version of the file. Save the example as `collect.xml`, start the mock on the day the example was written for, and ask what it thinks:

```bash
pip install mock-bank
mock-bank --port 8090 --clock 2026-12-14T09:00
```

```bash
curl -s --data-binary @collect.xml http://127.0.0.1:8090/_mock/validate
```

```
pain.008.001.08 ACME-DD-0001: 1 batch, 1 collection, 0 findings
```

That only checks the file. To have the bank act on it, send it to `/payments` instead. The answer says the collection is accepted and will settle on 15 December, and the bank's own reply, a `pain.002`, is waiting at `/_mock/mailbox`.

## Four ways to get it refused

I broke the file four ways. The messages are mock-bank's, and the codes are the ISO 20022 reason codes it uses.

**The total is wrong.** `AM10`. Two digits swapped in `CtrlSum`:

```
CtrlSum says 1500.05 but the amounts in the file sum to 1500.50
```

**The account number is mistyped.** `AC01`. An IBAN carries two check digits, so one wrong digit shows:

```
NL58MOCK0000000004 fails its check digits
```

**There is no mandate.** `MD02`. The file can be valid XML without one, and SEPA still requires it:

```
the collection states no MndtId and no DtOfSgntr under DrctDbtTx/MndtRltdInf
```

**The fields are in the wrong order.** `FF01`. In this format the order counts, which catches people who build the XML by hand:

```
Dbtr is out of order: the standard puts it before DbtrAcct
```

## Before you send one to a real bank

- **Ask for your bank's guide.** Banks differ in which optional fields they want and which version they take. You may still meet the older `pain.008.001.02`, which names a few fields differently: the bank code, for one, is `BIC` there and `BICFI` here.
- **Ask how many days ahead it wants the file.** The example asks for the next day, and many banks want longer.
- **Get your own creditor identifier.** The one above is invented.
- **Don't treat accepted as paid.** A customer can ask for a SEPA Core collection back for eight weeks, without giving a reason. [A Direct Debit Can Still Come Back](/blog/2026/10/05/a-direct-debit-can-still-come-back) follows one that does.

*Checked on 14 December 2026 against mock-bank 0.9.0. The field rules were checked against [Nordea's guide to pain.008.001.08](https://www.nordea.com/en/doc/mig-pain-008-001-08-direct-debits-sepa-updated-0.pdf), version 2.2, and the eight weeks against the [Bundesbank's page on SEPA direct debit](https://www.bundesbank.de/en/tasks/payment-systems/services/sepa/content/sepa-direct-debit-626654).*
