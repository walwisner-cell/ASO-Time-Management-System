# v149 — Holiday pay hours in the totals

## What I changed

The holiday pay hours are now added into the hours totals on the Staff Timesheet Report (screen, print, signature copy and PDF), so the totals match what is paid.

Example: 32 hours worked, plus 8 hours of holiday pay for Thanksgiving.

| Where | Before (v148) | Now |
|---|---|---|
| Top box | Total hours worked 32.00 | **Total hours 40.00** (32.00 worked + 8.00 holiday) |
| Week 1 total, Hours | 16.00 | **24.00** (16 worked + 8 holiday) |
| Total for pay period, Hours | 32.00 | **40.00** |
| Yellow line above the total | Holiday pay (paid time, …) | **Included above:** holiday pay (paid time, …) |
| Hours by location | Usene House only | Usene House, a yellow **Holiday pay 11/26** row (8.00 hrs, $12.00, $96.00), and a **Total** row (4 shifts, 40.00 hrs, 32.00 regular, $480.00) |

The "Included above:" wording makes clear that the 8 hours are already in the week total, so nobody adds them twice.

## What does not change

- Regular hours (32) and overtime hours stay as hours worked. Holiday pay still never counts toward overtime.
- When a person has no holiday pay, everything looks as before ("Total hours worked", no extra rows).
- The pay amounts do not change. v148 already paid them; this only shows the hours in the totals.

## Files

- ASO_OT_SYSTEM_SQL.html
- test-holiday-pay.js (75 checks)
- server.js is not changed
