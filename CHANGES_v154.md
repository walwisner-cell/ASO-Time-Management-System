# v154 — Every pay period since January can be picked

## Why

The Payroll page only listed the current pay period and the periods that already had shifts. The Add Shift form only went back 6 pay periods. So January to July could not be seen on Payroll, and late time for those periods could not be entered.

## What I changed

- **Payroll & Taxes, Pay Period Setup:** the period list now shows every pay period since January 1 of this year, newest first. A period with no time entered yet shows "(no data)". Future periods are not listed.
- **Add Shift (Timesheet Log):** the "Entering shifts for" pay period list now goes back to the first pay period of the year, so late time for any period this year can be entered.
- In early January, both lists still go back at least 6 pay periods, so the last periods of the previous year can still be picked.

## What does not change

- A pay period that has been **confirmed for payroll stays locked**. Late time for a confirmed period needs that payroll unlocked first, then confirmed again. This keeps the hours already sent to ADP from changing unnoticed.
- The date of a new shift must still fall inside the pay period chosen in Add Shift.

## Files

- ASO_OT_SYSTEM_SQL.html
- test-staff-history.js: the "change dated in the future" check now uses today's date + 30 days, so it no longer fails as the calendar moves on
- server.js is not changed
