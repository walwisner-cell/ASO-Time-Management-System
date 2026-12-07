# v150 — One holiday benefit per person, and salaried staff

## The holiday rule, final

Each person gets **one** benefit for a holiday:

| On the holiday the person… | They get |
|---|---|
| **Worked** | Those hours are paid at **time and a half** ($12/hr → $18/hr: an 8-hour shift is $144). The hours count toward overtime like any hours worked. **No 8 hours on top**, even if they also worked the day before or after. |
| Was **off**, but worked the **day before or the day after** | **8 hours holiday pay** at the base rate ($96 at $12/hr). Holiday pay is not hours worked and does not count toward overtime. |
| Was off and did not work the day before or after | Nothing for the holiday |

An hour on the holiday that is already overtime stays at the overtime rate (1.5 ×). It is never 1.5 × 1.5.

## What I changed

- **Worked the holiday:** the line now reads "Holiday — Thanksgiving Day · Worked · hours worked paid at time and a half". It no longer says "worked the day before or after", and no 8-hour holiday pay is added. The shift itself shows "Holiday ×1.5".
- **Salaried staff:** the holiday now shows on their timesheet the same way, and the 8 holiday hours are included in their hour totals when they qualify. Their pay stays their fixed salary, so the "Holiday pay hours" box says "included in salary". (Most ASO staff are hourly. Anyone set to Salary by mistake should be changed to Hourly in the Staff Register.)
- **"-0.00" fixed:** an hours figure that rounds to zero now shows "0.00", never "-0.00".
- **Pay Settings:** the help text under the holiday pay box states the rule above.

## Files

- ASO_OT_SYSTEM_SQL.html
- test-holiday-pay.js (77 checks)
- server.js is not changed
