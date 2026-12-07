# v146 — Holiday pay

## The rule

On a holiday ticked in Pay Settings:

| What happened | What is paid |
|---|---|
| Did not work the holiday, but worked the day before **or** the day after | **8 hours holiday pay** at the base rate |
| Worked on the holiday | The hours entered, paid as normal. No extra holiday pay. |
| Did not work the day before or the day after | No holiday pay |
| Holiday is today, and the day after has not come yet | Pending. It is paid once the day after is worked. |

- **Who is eligible:** hourly Full-Time and Part-Time staff by default. PRN and Temporary staff can be ticked in Pay Settings. Salary and External staff are not affected. Inactive staff are not paid holiday pay.
- **Approved time off** on the day before or after does not count as worked. A rejected shift does not count either.
- **Base rate:** the staff member's own rate on that date. If they have none, the home house rate is used.
- **Overtime:** holiday pay is paid time, not hours worked. It never counts toward overtime. A staff member's overtime is exactly the same with or without the holiday.
- **New hires:** someone hired after the holiday gets nothing for it.

## Pay Settings

Under "Holidays shown on the timesheets" there is a new yellow box:

- **Pay holiday pay** (on/off)
- **Holiday pay hours** (8 by default, more than 0 and up to 24)
- **Who gets holiday pay**: Full-Time, Part-Time, PRN, Temporary (temp staff)

Only an admin can change these. The server checks them before saving.

## Where it shows

- **Staff Timesheet Report** (screen, print and PDF):
  - a yellow holiday row: "Holiday pay — Thanksgiving Day · Worked the day before (Wed 11/25)", with 8.00 hours and the pay
  - "+ 8.00 holiday pay hrs" on that week's total
  - a separate holiday pay line above the period total
  - the total reads "32.00 hrs worked + 8.00 holiday = 40.00 paid hrs"
  - a "Holiday pay hours" box, and Gross pay shows "reg + holiday + OT"
  - a paid or pending holiday is always listed, even with "List every day" unticked
  - a holiday with no pay says why: "No holiday pay — did not work the day before or the day after", or "No holiday pay — PRN staff are not eligible"
  - a pending holiday is listed under "Items to review" so it is settled before payroll
- **Payroll & Taxes**: a separate row per person, "HOLIDAY PAY — Thanksgiving Day", with the hours and amount. It is in Gross Pay and in the finalized payroll, and a "Holiday Pay Hrs" box is added.
- **Pay stubs** (screen and PDF): an earnings line "Holiday pay — Thanksgiving Day".
- **CSV exports**: holiday pay hours and amount in the summary, plus a "Holidays and holiday pay" list with the outcome for each person.

## What does not change

- Hours worked, regular hours and overtime hours are not changed.
- The house-hours, overtime and lateness pages count hours worked only, so holiday pay is not in them.
- A holiday falling on the last day of a pay period: if the person did not work the day before, the pay waits for the day after, which is in the next period. Run payroll after that day, or the holiday stays "pending" for that period.

## Business and legal (not code)

- Pennsylvania and federal law do not require holiday pay. ASO's written holiday policy in the employee handbook must state the same rule: the eligible staff, the 8 hours, the day before or day after, and that working the holiday is paid as normal.
- If ADP is used to pay, enter holiday pay there under its own earnings code (for example "HOL"), not as regular hours.

## Files

- ASO_OT_SYSTEM_SQL.html
- server.js: holidayPay is kept with the other pay settings (no new database column)
- test-holiday-pay.js (new, 51 checks)
- test-management-report.js, test-staff-history.js, test-staff-report.js and test-payroll-inactive-interaction.js now load the holiday pay code
- test-staff-history.js: the "default date" check now follows today's pay period, so it no longer fails as the calendar moves on
