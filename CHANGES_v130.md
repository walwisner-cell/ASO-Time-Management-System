# v130 — "Issues and actions" page removed from the Management Report

## What changed
- I took the "Data and system issues found in these records" and "Recommended actions" page out of the Management Report, at the owner's request.
- The CSV no longer has the DATA ISSUES and RECOMMENDED ACTIONS sections.
- The report now has seven pages: summary, charts at a glance, hours and overtime, overtime rule check, locations and fatigue, lateness by house, and each person (the last one optional).
- Nothing else changed. The summary's "What management needs to know" still states the main findings, and every figure is the same as in v129.

## For whoever maintains this
`mrBuildManagementReport` still works out `rep.issues` and `rep.actions`, and they are still tested, but `mrReportHtml` and `mrExportCSV` no longer print them. To bring the page back, restore the "Page 5" block from v129.

## Checked
- `test-management-report.js`: 90 checks. The page count is now 7, and the test also checks that "Recommended actions" and "Data and system issues" are not on the page.
- `test-staff-history.js`: 42 checks.
- The figures were checked again against the confirmed timesheets (09/27 – 11/21/2026): DSP hours 10,582.27, overtime 695.22, and 108 late starts, unchanged.
- In the browser, the printed DSP report is 7 pages, with no issues or actions page.

## Files
ASO_OT_SYSTEM_SQL.html, test-management-report.js, MANAGEMENT_REPORT.md, CHANGES_v130.md.
