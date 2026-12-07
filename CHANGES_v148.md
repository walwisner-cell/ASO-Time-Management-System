# v148 — Holiday pay corrected: time and a half on the holiday, 8 hours for the day before or after

## The rule as Walter set it

There are two separate parts.

**1. Working on the holiday: time and a half**

Hours worked on a holiday are paid at 1.5 × the rate. This does not depend on the day before or the day after.

**2. Holiday pay: 8 hours**

8 hours of holiday pay at the base rate, **only if** the person worked the day before **or** the day after. Working only the holiday itself does not earn the 8 hours. (v147 wrongly paid the 8 hours for working the holiday itself. That is removed.)

| What happened | Paid (example: $12/hr, 8-hour shifts) |
|---|---|
| Worked Wed (day before), off on Thanksgiving | Wed $96 + holiday pay 8 hrs $96 |
| Worked Fri (day after), off on Thanksgiving | Fri $96 + holiday pay 8 hrs $96 |
| Worked Thanksgiving only | Thanksgiving 8 hrs × $18 = $144. No holiday pay. |
| Worked Wed and Thanksgiving | Wed $96 + Thanksgiving $144 + holiday pay $96 = $336 |
| Worked none of these days | Nothing for the holiday |

- **Everyone is eligible by default:** Full-Time, Part-Time, PRN and Temporary (temp staff). Salary and External staff are not affected. Inactive staff are not paid holiday pay or time and a half.
- **Overtime:** the hours worked on the holiday count toward overtime like any hours worked. An hour that is already overtime stays at the overtime rate (1.5 ×). It is never 1.5 × 1.5. The 8 holiday pay hours never count toward overtime.
- **Time off:** approved time off does not count as worked.
- **Overnight shifts:** a shift belongs to the date it starts on. A shift that starts on the holiday is paid at time and a half; one that starts the night before is not.

## Where it shows

- **Pay Settings:** a new tick box, "Pay time and a half for hours worked on the holiday" (on), under "Pay holiday pay".
- **Timesheet:** the holiday shift shows "Holiday ×1.5" in Entry / notes, and its pay is at time and a half.
  - Someone who worked the holiday only sees "Holiday — Thanksgiving Day · Worked · hours worked paid at time and a half · No holiday pay — did not work the day before or the day after".
  - Gross pay reads, for example, "$480.00 reg + $48.00 holiday ½-time + $96.00 holiday + $0.00 OT".
  - A note under "Items to review" states the time-and-a-half hours and amount.
- **Payroll:** the time and a half is in the house row's gross. Holiday pay stays on its own row.
- **Pay stubs:** a separate line, "Holiday time and a half (extra ½)", with hours × half the rate. The Regular line shows the normal rate.

## Files

- ASO_OT_SYSTEM_SQL.html
- server.js (checks the new time-and-a-half switch)
- test-holiday-pay.js (68 checks)
- test-management-report.js, test-staff-history.js, test-staff-report.js, test-payroll-inactive-interaction.js (load the new code)

## Business and legal (not code)

- Paying time and a half on a holiday is ASO's own policy. The law does not require it. Put the same two-part rule in the employee handbook.
- In ADP, pay the extra half under a holiday premium code, and pay the 8 holiday hours under a holiday code (for example "HOL"), so neither is mixed in with regular hours.
