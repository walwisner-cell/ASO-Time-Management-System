# v126 — Management Report (DSP staff and Office staff)

## What it does
I added a new page, Reports → **Management Report**. It gives management one report over one or more pay periods, for one staff group:
- **DSP staff — houses**: job title DSP, home location a house (or Lead Staff). Office staff are left out.
- **Office staff**: home location is the Office, any position.

It has six pages: summary, hours and overtime, overtime rule check, locations and fatigue, issues and actions, and each person's totals. It prints in landscape (use "Save as PDF" in the print window for a PDF) and downloads as CSV. The full description is in MANAGEMENT_REPORT.md.

## How it works (for whoever maintains this)
- Everything is prefixed `mr`. `mrBuildManagementReport(group, periods, allComputed, staffList, locationNames)` is pure. For each person and pay period it calls the existing `srBuildStaffReport()`. All hours, regular hours and overtime therefore come from `computeShiftsWithOT()`, and nothing is calculated twice.
- `mrGroupOf(st)`: `srIsOffice(st)` → office; job title blank, DSP or "direct support" → dsp; otherwise other (in neither report).
- `mrPeriodsEnding(lastStart, count)` uses `periodIndexForDate` / `periodBoundsByIndex`, never milliseconds, so it is correct across clock changes.
- `mrCompliance(r)`: hours above 40 in each full workweek, the gap compared with the overtime paid, overtime with all locations combined (`otHrsCombined`), and an 8 and 80 estimate (it uses each shift's start date as the workday). Only hourly staff are counted. Display only; it changes no pay.
- The issues found: inactive staff with hours; two staff records with the same name; names with stray characters; a home location where no shifts are worked; salary or external pay; shifts at a location not on the Locations page; rejected shifts; Office weekday shifts with no break taken off (`shiftBreakMin`); and pay periods not confirmed (`srRangeStatus`).
- Staffing advice is given only for locations that are home to someone in the group.
- With more than six pay periods, the per-period columns are left out of the printed tables (the CSV keeps them).
- Access: `PAGE_ROLES.mgmtreport` = admin, supervisor, viewer; for custom roles, `PAGE_REQUIRED_PERMISSION.mgmtreport` = `reports_view`. "Timesheet entry only" accounts cannot open it, because `canAccessPage` already limits them to the Timesheet Log and Staff Report.
- Printing: `body.mr-printing` (the same pattern as `sr-printing`), `@page mrpage` letter landscape, and `.mr-sheet` 11 inches wide on screen.
- Toasts use "Nothing to print yet —" and "Nothing to export yet —". The existing Problem Helper rule "Nothing to work with yet" covers both.
- No server change. Nothing in the DATABASE LAYER block changed, so `patch_html.py` needs no change. Note: `patch_html.py` already did not reproduce the v125 file before this update, so its sync check has been out of date for some time. This update does not change that.

## Checked
- `test-management-report.js`: 63 checks, all passed.
- The existing tests still pass: test.js 119, test-staff-report.js 121, test-entry-scope.js 30, test-problem-helper.js 26, test-adp-match.js 108, test-shift-checks.js 20.
- In a real browser, logged in as admin with demo staff, I opened the page and checked both groups, the overtime pay box and the CSV download. The printed version came out as six landscape pages with nothing cut off.

## Files
ASO_OT_SYSTEM_SQL.html, test-management-report.js, MANAGEMENT_REPORT.md, CHANGES_v126.md.
This update also carries v121 to v125 unchanged (server.js, test-staff-report.js, STAFF_TIMESHEET_REPORT.md, CHANGES_v121.md to CHANGES_v125.md), so it works whether your last push was v120 or anything up to v125.
