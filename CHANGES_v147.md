# v147 — Holiday pay: the day before, the holiday itself, or the day after

## What I changed

Holiday pay now follows the rule as Walter set it:

| What happened | What is paid |
|---|---|
| Worked the day before the holiday | 8 hours holiday pay |
| Worked the holiday itself | 8 hours holiday pay **plus** the hours worked, paid as normal |
| Worked the day after the holiday | 8 hours holiday pay |
| Worked none of the three days | No holiday pay |

- Holiday pay is paid **once** per holiday. Someone who works the day before and the holiday gets 8 hours, not 16.
- **Everyone is eligible by default:** Full-Time, Part-Time, PRN and Temporary (temp staff). A type can still be unticked in Pay Settings.
- Salary and External staff are still not affected, and Inactive staff are still not paid holiday pay.
- Holiday pay still does not count toward overtime. Approved time off still does not count as worked.

## On the timesheet

A person who works on the holiday now sees two lines on that date:

1. "Holiday pay — Thanksgiving Day · Worked on the holiday — hours worked are paid as well", with 8.00 hours and $96.00
2. their shift, paid as normal

A person who did not qualify sees: "No holiday pay — did not work the day before, the holiday or the day after".

The Pay Settings wording, the payroll rows, the pay stubs, the CSV exports and the PDF follow the same rule.

## If Pay Settings was already saved in v146

If "Save & Apply" was clicked after v146 was installed, only Full-Time and Part-Time are ticked. Tick PRN and Temporary (temp staff) and click "Save & Apply" again.

## Files

- ASO_OT_SYSTEM_SQL.html
- test-holiday-pay.js (57 checks)
- server.js is not changed
