# v131 — Who covered each late start

## What it does
On the Management Report's Lateness page, every late start now shows who covered the time between the shift start and the late arrival:
- **stayed until**: staff from the previous shift at that house who stayed past the shift start, until about when the late staff arrived (up to an hour after). It shows when they left and how many minutes they covered.
- **also on duty**: anyone else working at the house at that time, for example a double shift or the second staff on the shift.
- **no one recorded at the house**: minutes when the time log sheets show nobody at the house. These are shown in red.

Also new on the page:
- Two tiles: the time covered by staff staying over, and the time with no one recorded.
- Two columns in the house table, for the same two figures.
- A **"Who covered"** table: who stayed over, for whom, at which houses, how many times and for how long.

The day-by-day list has a "Who covered" column in place of "Finished". The CSV has three new columns (who covered, minutes covered, minutes with no one recorded) and the "Who covered" table.

## How it works (for whoever maintains this)
- `mrCoverage(house, S, A, lateStaffId, atHouse, absStart, absEnd)` looks at every shift at the house, from all staff and any group, that overlaps the gap from S (when the shift should have started) to A (the late arrival).
  - It counts as a stay-over when the shift started before S and ended no more than 60 minutes after A.
  - Anything else counts as "also on duty".
- `mrUnion` adds up overlapping time, so two people covering the same minutes are not counted twice.
- The coverage figures go on each late-start item (`coveredBy`, `onDuty`, `coveredMin`, `emptyMin`), plus totals per house and `late.coverers`.
- `mrCoverText` builds the line for the page and `mrCoverPlain` the line for the CSV.

## Checked
- `test-management-report.js`: 97 checks. The 7 new ones cover:
  - a full cover by staying over;
  - nobody at the house;
  - a double shift that counts as "also on duty", not as staying over;
  - a part cover with a 30-minute gap;
  - the totals, the "Who covered" table and the wording.
- `test-staff-history.js`: 42 checks.
- Real timesheets (09/27 – 11/21/2026, DSP staff):
  - 108 late starts;
  - 58 h 57 min covered by staff staying over;
  - 25 late starts with time when no one was recorded at the house, 17 h 01 min in all;
  - hours and overtime still match the confirmed PDFs.
- Browser: the Lateness page shows the new tiles, columns and table with no errors.

## Honest limits
- Cover is taken from the time log sheets. If a sheet shows planned times rather than real ones, the cover shown will be wrong too. ADP punches are the check.
- "Stayed until" means the person was still recorded at the house. It doesn't say whether they were asked to stay.

## Files
ASO_OT_SYSTEM_SQL.html, test-management-report.js, test-staff-history.js, MANAGEMENT_REPORT.md, CHANGES_v130.md, CHANGES_v131.md.
This update includes v130, so it works whether your last push was v129 or v130.
