---
title: "Split Bill Calculator with Settle-Up | FastKit"
description: "Split a restaurant or trip bill equally or by item, add service and tax, round to 1,000, and see who pays whom in the fewest transfers."
h1: "Split bill calculator"
lead: "Add the people and the bill, split equally or item by item, and record who paid. You get each person's share and the smallest set of transfers to settle up."
faq:
  - q: "How does splitting by item work?"
    a: "Each item is divided equally among the people ticked for it; if nobody is ticked, the whole group shares it. Service and tax are allocated in proportion to each person's items."
  - q: "In what order are service and tax applied?"
    a: "Service (or tip) is a percentage of the items; tax is a percentage of items plus service. If your bill already includes tax, set tax to 0."
  - q: "How are the transfers chosen?"
    a: "People who owe are matched with people who overpaid, exact matches first, so there are never more transfers than people minus one."
---

## How to use it

1. Add everyone's name (at least two people).
2. Choose **Equally** and enter the total, or **By item** and tick who shared each item.
3. Enter service/tip and tax percentages and optionally round shares to 1,000.
4. Pick one payer or enter how much each person paid.
5. Review the shares and the "who pays whom" list, then copy the result to your group chat.

## The maths

Total = items + service + tax on (items + service). Each share = total × that person's items ÷ all items, with remainders allocated so the shares add up exactly. Balance = paid − share.

Results are for reference only — always check against the actual receipt. Need a payment QR code in Vietnam? Try the [VietQR generator](/en/vietqr-generator).
