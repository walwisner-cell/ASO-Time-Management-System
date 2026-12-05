# v144 — Holidays and off days on the timesheets

## What I added

**1. Holidays are marked.** The six major holidays are shown on their dates:
- New Year's Day
- Memorial Day
- Independence Day
- Labor Day
- Thanksgiving Day
- Christmas Day

A holiday is shown on the day itself, not moved to a Friday or Monday, because the houses run every day.

- **Staff timesheets** (on screen, printed and PDF): a highlighted line for the holiday.
  - Worked: "Thanksgiving Day (holiday) — worked", above that day's shifts.
  - Not worked: "Off day — Thanksgiving Day (holiday)".
- **House timesheets:** the day's heading shows the holiday, for example "Thu 11/26/2026 · Thanksgiving Day (holiday)".
- **Timesheet Log:** a small holiday tag under the date of any shift worked on a holiday.

Holidays are only marked. Pay does not change.

**2. Off days.** "List every day" is now ticked by default on the Staff Timesheet Report, so every day of the pay period is shown.
- A day with no shift says **"Off day"**.
- A day of approved time off says so, for example "Time off — Paid time off".
- A holiday off says "Off day — Thanksgiving Day (holiday)".

You can untick "List every day" to show only the days worked. A holiday that was worked is still marked.

**3. Choose the holidays in Pay Period Setup.** A new section, **Holidays shown on the timesheets**, lists all 11 federal holidays with this year's dates. The six major ones are ticked.
- Tick or untick any of them.
- Add ASO's own days in the box, one per line, for example "12/24/2026 Christmas Eve".
- A line the system can't read is refused with a message and a help panel, and nothing is saved.

**4. A fix: the Office break minutes are now kept.** The "Office Break, Weekdays (minutes)" setting in Pay Period Setup was never saved on the server. After every reload it went back to 30. It is now saved, together with the holidays.

**server.js:** the pay_config table has a new column, extra_data, which is added when the server starts. It holds the Office break minutes, the holidays and ASO's own days. The server checks them:
- the break must be 0–120 minutes
- holidays must be ones the system knows
- ASO's own days need real dates and names of up to 60 characters

Only an admin can change them.

## Tests

- `node test-holidays.js` (new): 19 passed. It checks:
  - the holiday dates for 2026 and 2027 against the calendar (for example Thanksgiving 11/26/2026 and 11/25/2027, Memorial Day 05/25/2026)
  - the default six
  - the Pay Settings choices and ASO's own days
  - "Off day", a worked holiday, a holiday off and approved time off
  - that nothing is dropped
  - the page parts
- `node test-staff-history.js`: 56 passed. The 5 new checks cover saving the Office break, the holidays and ASO's own days, and refusing a bad date or an unknown holiday.
- `node test-staff-report.js`: 121 passed. Days with nothing worked now say "Off day".

I also checked it in a browser:
- Pay Period Setup shows the list. Christmas Eve 12/24/2026 is still there after a reload, and a wrongly written line is refused.
- The Timesheet Log shows "Thanksgiving Day" under 11/26/2026.
- The staff timesheet for 11/21 – 12/04/2026 lists every day: "Off day" on the days not worked, and the highlighted "Thanksgiving Day (holiday) — worked" line.
- The PDF shows the same.
