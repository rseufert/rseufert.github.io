---
layout: post
title: "How to Read a 997 Rejection"
date: 2026-12-14
description: "An EDI 997 that rejects a purchase order, read line by line: the segment, the element and the reason. With the error codes and a way to make your own."
image: /blog/edi_plain.png
---

You sent a purchase order and got this back:

```
ST*997*0001~
AK1*PO*101~
AK2*850*0001~
AK3*PO1*5*PO1*8~
AK4*2*330*6*TEN~
AK5*R*5~
AK9*R*1*1*0~
SE*8*0001~
```

It says: *in your 850, the fifth segment is a `PO1`, its second element holds `TEN`, and that isn't allowed there. The order is rejected.* Here is how to read that out of it.

## Line by line

**`AK1*PO*101`** is the group you sent. `PO` is the code for purchase orders, from your `GS01`, and `101` is the group's control number, from your `GS06`.

**`AK2*850*0001`** is the document inside the group: an 850, with control number `0001` from your `ST02`. You need both numbers to find it, because `ST02` only has to be unique within its group.

**`AK3*PO1*5*PO1*8`** is the segment at fault: a `PO1`, the fifth segment, in the `PO1` loop. Count from `ST`, which is 1. The `8` means the trouble is in one of its elements, so an `AK4` follows.

**`AK4*2*330*6*TEN`** is the element. It is the second in the segment, so `PO102`. `330` is the number X12's dictionary gives that element, Quantity Ordered. `6` means an invalid character, and `TEN` is what you sent. Many partners leave that last part out, above all for this error.

**`AK5*R*5`** is the verdict on the document: `R`, rejected, and `5`, because one or more segments were in error.

**`AK9*R*1*1*0`** is the verdict on the group: rejected. You said it held one document, one was received and none were accepted.

Now look at what was sent. Counting from `ST`, this is the fifth segment:

```
PO1*2*TEN*EA*4.15**VP*BRKT-050~
```

The quantity is a word. It should be `10`.

## The codes you'll meet most

**The verdict, in `AK501` and `AK901`**

- `A`: accepted
- `E`: accepted, with errors noted
- `P`: partly accepted (`AK901` only)
- `R`: rejected

**The segment, in `AK304`**

- `1`: not a segment anybody knows
- `2`: not expected here
- `3`: a required segment is missing
- `7`: out of order
- `8`: an element in it is wrong, see the `AK4`

**The element, in `AK403`**

- `1`: a required element is missing
- `4` and `5`: too short, too long
- `6`: an invalid character
- `7`: not one of the allowed codes
- `8` and `9`: not a valid date, not a valid time

**The document, in `AK502`**

- `3`: the control numbers in `ST` and `SE` don't match
- `4`: `SE` gives the wrong number of segments
- `5`: one or more segments are in error, see the `AK3`

Not every rejection has an `AK3`. With a wrong count in `SE`, no single segment is at fault, and all you get is `AK5*R*4`.

## Accepted doesn't mean agreed

A 997 that says `A` means the file could be read. It doesn't mean your supplier will ship. That answer is the 855, and it can still turn down every line of an order the 997 accepted.

## Make one yourself

[mock-edi](/mock-edi/) plays the supplier and sends real 997s, which is where the one above came from.

```bash
pip install mock-edi
mock-edi --port 8080
```

Save this as `order.edi`:

```
ISA*00*          *00*          *ZZ*ACME           *ZZ*MOCKEDI        *261214*0900*U*00401*000000101*0*T*>~
GS*PO*ACME*MOCKEDI*20261214*0900*101*X*004010~
ST*850*0001~
BEG*00*NE*4500002001**20261214~
N1*BY*ACME Corporation*92*ACME~
PO1*1*100*EA*12.50**VP*WIDGET-001~
PO1*2*TEN*EA*4.15**VP*BRKT-050~
CTT*2~
SE*7*0001~
GE*1*101~
IEA*1*000000101~
```

Then send it, and collect the answer:

```bash
curl -s --data-binary @order.edi http://127.0.0.1:8080/edi
curl -s "http://127.0.0.1:8080/_mock/mailbox?raw"
```

The first command prints a receipt from the mock itself. The second prints the 997, inside the envelope every EDI file has: `ISA` and `GS` before it, `GE` and `IEA` after. The eight lines at the top of this post are the part from `ST` to `SE`.

To fix it, change `TEN` to `10`. Then give the file new control numbers, because a partner may refuse a number it has already seen: `000000102` in `ISA` and `IEA`, and `102` in `GS` and `GE`. Send it again and the 997 says `AK5*A`, with an 855, an 856 and an 810 behind it.

Reading a rejection is the easy half. The harder one is noticing when no 997 comes at all, which is part of [Three EDI Behaviours You Can't Rehearse](/blog/2026/09/25/three-edi-behaviours-you-cannot-rehearse).

*Checked on 14 December 2026 against mock-edi 0.9.0, using X12 version 004010. The codes were checked against [Microsoft's list](https://learn.microsoft.com/en-us/azure/logic-apps/logic-apps-enterprise-integration-x12-997-acknowledgment).*
