# v145 — Timesheet wording for days with no hours

## What I changed

The timesheet now says only what the records show. It never gives a reason why someone did not work, because the system has no schedule to know it.

| Day | Before (v144) | Now |
|---|---|---|
| Past day, no shift recorded | Off day | **No hours recorded** |
| Today or a later date | Off day | **Not yet worked** |
| Approved time off | Time off — Paid time off | **Approved time off — Paid time off** |
| Holiday, worked | Thanksgiving Day (holiday) — worked | **Holiday — Thanksgiving Day · Worked** |
| Holiday, no shift | Off day — Thanksgiving Day (holiday) | **Holiday — Thanksgiving Day · No hours recorded** |
| Holiday still ahead | — | **Holiday — Thanksgiving Day · Not yet worked** |

## Why this wording

The staff member and the supervisor sign the timesheet as a payroll record.

- "Off day" says the day off was approved or scheduled, which the system cannot know. The day may have been a call-out, a no-show, or a time sheet that was never entered.
- "Absent" or "no-show" suggests misconduct. That belongs in an attendance or disciplinary record with a manager's notes, not on a pay record.
- "No hours recorded" is a plain fact.
- "Not yet worked" keeps a draft timesheet for the current period from showing days that have not happened as days off.

The same wording appears on screen, in print and in the PDF. In the PDF the "·" prints as "|".

Nothing else changed. There are no changes to server.js or the database.

## Tests

- `node test-holidays.js`: 22 passed. The 3 new checks cover today and later dates, a holiday still ahead, and that "Off day", "Absent" and "Day off" are not used.
- `node test-staff-report.js`: 121 passed.

I also checked it in a browser:
- The timesheet for 11/21 – 12/04/2026 shows "No hours recorded" and "Holiday — Thanksgiving Day · Worked".
- The current period (from 12/05/2026) shows "Not yet worked".
- The PDF shows the same wording.
