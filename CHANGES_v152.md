# v152 — Holiday pay for working the holiday = the hours worked that day

## The holiday rule

**Holiday pay is paid once per holiday, at the regular rate:**

- **Worked the holiday:** holiday pay is the hours they actually worked that day. For example, 7.50 hours worked means 7.50 hours of holiday pay.
- **Off on the holiday, but worked the day before or the day after:** 8 hours of holiday pay (the hours set in Pay Settings).
- **Off on the holiday and the days around it:** no holiday pay.

**Working on the holiday is also paid at time and a half.** The hours count toward overtime like any hours worked. Working the day before or after is paid at the regular rate.

## Example: Ekram Boukhiar, $18.50/hr, worked 7.50 hours on Thanksgiving

| Line | Hours | Pay |
|---|---|---|
| Thanksgiving shift at time and a half (7.50 × $27.75) | 7.50 | $208.13 |
| Holiday pay — Thanksgiving Day (7.50 × $18.50) | 7.50 | $138.75 |

The top boxes read "Holiday pay hours 7.50" and "Total hours 45.02" (37.52 worked + 7.50 holiday).

## What changed from v151

v151 paid a fixed 8 hours of holiday pay to someone who worked the holiday. v152 pays the hours they actually worked that day. Staff who were off on the holiday still get 8 hours.

## Files

- ASO_OT_SYSTEM_SQL.html
- test-holiday-pay.js (77 checks)
- server.js is not changed
