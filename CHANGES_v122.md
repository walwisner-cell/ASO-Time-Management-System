# v122 — Time entered no longer disappears when a save fails

## What happened to Theophilus Browne
He typed his time log entries and they were gone afterwards. I found how this happens:
- If the server refuses one entry (for example a staff member or house that is not on his Timesheet access list), the entry stayed on his screen as if it were saved.
- Every entry he typed after that was refused too, because each save carried that same refused entry along with it.
- If his session ran out (1 hour with no activity) or the server restarted after an update, nothing was saved, but everything still showed on his screen.
- When the page was refreshed, all of those entries were gone.
- The help panel told him to export a backup from Data Manager, but timesheet-entry users don't have Data Manager.
- The "Shift added" message also told him to "Go to Data Manager to Save Data Into File", which he can't do and doesn't need to. Shifts save straight to the server.

## The fix
- **Refused entry:** the screen reloads from the server right away, so it only shows what is really saved. The panel names the shift that was not saved (staff, date, time, house), says why, and says how to fix it. Entries typed after that save normally.
- **Signed out or no connection:** the shifts typed since the last good save are kept in that browser. After signing in again on the same computer, the system puts them back, saves them, and shows a green message listing them.
- **Outside his access:** a new help panel, "This shift is outside your timesheet access", tells him to check the staff and house, and to ask an admin to add them under Passwords → his name → Timesheet access.
- The "Shift added" message now just says "Shift added — 8 hrs".
- Saves now go one at a time, in order, so an older save can never overwrite a newer one.

## What it can't do
Shifts that were already lost before this update can't be recovered by the system. They have to be entered again from the time log sheets.
Edits or deletes of existing shifts made while signed out are not kept, only new shifts.

## Checked
I tested it in a browser: a normal entry, a refused entry followed by a good one (the good one saved), and signing out in the middle of entering (the shift came back and was saved after signing in). All tests pass: 119, 121, 30 and 26.

## Files
ASO_OT_SYSTEM_SQL.html, CHANGES_v122.md (this update also carries v121: STAFF_TIMESHEET_REPORT.md, CHANGES_v121.md).
