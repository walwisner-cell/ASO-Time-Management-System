# v151 — Holiday: one 8-hour payment, plus time and a half for working it

## The holiday rule

**1. Holiday pay: one payment of 8 hours per holiday**

The person gets it if they worked **the holiday itself, OR the day before, OR the day after**. It is paid once, even if they worked two or all three of those days.

**2. Working on the holiday: time and a half**

Hours worked on the holiday are also paid at 1.5 × the rate. Those hours count toward overtime like any hours worked. An hour that is already overtime stays at the overtime rate (never 1.5 × 1.5).

Example at $12/hr. The person worked Wed, Thanksgiving (8 hrs) and Fri:

| Line | Hours | Pay |
|---|---|---|
| Thanksgiving shift at time and a half | 8.00 | $144.00 |
| Holiday pay — Thanksgiving Day (one time) | 8.00 | $96.00 |

At the top of the timesheet: **Total hours 56.00** (48.00 worked + 8.00 holiday), and a **Holiday pay hours 8.00** box.

The holiday line reads "Holiday pay — Thanksgiving Day · Worked on the holiday — hours worked paid at time and a half". It does not mention the day before or after when the person worked the holiday itself.

| Holiday week | Holiday pay (once) | Time and a half |
|---|---|---|
| Worked the holiday | 8 hours | Yes, on the holiday hours |
| Off on the holiday, worked the day before or after | 8 hours | No |
| Worked none of the three days | None | No |

## What changed from v150

v150 left out the 8 hours for people who worked the holiday. v151 pays it once, as shown above. Everything else in v150 stays: salaried staff see the holiday on their timesheet, and "-0.00" never shows.

## Files

- ASO_OT_SYSTEM_SQL.html
- test-holiday-pay.js (77 checks)
- server.js is not changed
