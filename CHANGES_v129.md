# v129 — Charts in the Management Report, a more accurate lateness rule, and a check against the confirmed timesheets

## What it does
- **Charts.** A new "Charts at a glance" page after the summary shows overtime hours and hours worked per pay period, overtime by location, overtime by person (top 10), and late starts by house and by person. The overtime rule check page has a chart beside its table, comparing overtime paid with the other methods. The locations and fatigue page shows hours at other locations and shifts of 16+ hours by person. A "Charts" box turns them off. The charts are plain SVG drawn from the same figures as the tables, so they print and save to PDF with the pages. Grey bars, with blue on the bar each chart is about.
- **Lateness rule made more accurate.** Each start is now measured from the **nearest** 6 AM, 2 PM or 10 PM. Before, a 1:00 PM start counted as 7 hours late for the 6 AM shift, when it is really an early arrival for the 2 PM shift. Arriving early is never late. A start 15 minutes or more after the nearest shift start is still late, including hours late.
- **Layout.** The report has eight pages. Each fits on one landscape sheet; the Lateness page can run longer when there are many late starts.

## Accuracy check against ASO's confirmed timesheets
I loaded the four confirmed pay periods (09/27/2026 – 11/21/2026, 1,325 shifts, from the PDF exports) into the system's own calculation and ran the report on them. The results:
- All 1,325 shifts: the same regular and overtime split as the PDFs.
- Every person's period totals: match.
- DSP report and Office report period totals: match the PDFs.
- Every house total: matches the House Time Reports.
- Hours above 40 in a workweek not paid as overtime (466.12 for DSP staff): matches the timesheets' own "Overtime cross-check" notes. My first comparison was 24 hours short, because of one note that runs onto a second line in the PDF. The report was right.
- Lateness on the real data: 108 late starts (DSP), most at Serah House. Under the old rule it would have been 123: the 15 that were really early arrivals are no longer counted.
This check used real staff data, so it is not part of the files in this update.

## How it works (for whoever maintains this)
- `mrChartH(title, rows, note)` and `mrChartV(title, rows, note)` return `<figure class="mr-chart"><svg …>` with `aria-label` and a `<title>` on each bar. `mrCharts(...)` lays them out two to a row (`.mr-charts`). Colours: `MR_BLUE`, `MR_GREY`, `MR_INK`, `MR_DIM`. `opts.charts` comes from `#mr-opt-charts`.
- `mrLateBy(start)` compares the time since the previous shift start with the time until the next one. Late when the start is nearer the previous one (a tie counts as late); otherwise `{ minutes: 0, early: true }`.

## Checked
- `test-management-report.js`: 90 checks (new: the early-arrival cases, the 10 AM tie, 5:45 AM and 9:30 PM; bar lengths in proportion; zeros give no NaN; blue on the right bar; no charts or charts page when the box is off; the page count).
- `test-staff-history.js` 42. Other suites unchanged: test.js 119, test-staff-report.js 121, test-entry-scope.js 31, test-problem-helper.js 28, test-payroll-inactive-interaction.js 9.
- Browser: the printed DSP report is 8 pages with nothing cut off.

## Files
ASO_OT_SYSTEM_SQL.html, test-management-report.js, test-staff-history.js, MANAGEMENT_REPORT.md, CHANGES_v129.md.
This update also carries v121 to v128, so it works whether your last push was v120 or anything up to v128.
