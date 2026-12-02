# v125 — "Location" instead of "house" in the Staff Timesheet Report

## Why
Office staff work at the Office, not at a house. The Staff Timesheet Report said things like "Home house: Office", "worked across 2 houses" and "80 hrs at the assigned house first, then any house", which reads wrong for them.

## The change
I changed the wording to "location", so it fits the Office and the houses alike. Only the words change. Overtime, hours and pay are worked out exactly as before.
- "Home house" → "Home location"
- "House worked" → "Location worked"
- "Houses worked" → "Locations worked"
- "Hours by house" → "Hours by location"
- "worked away from home house" → "worked away from home location"
- "Hours at other houses" → "Hours at other locations"
- "Assigned-house overtime: … across 2 houses. Only hours at the assigned house count …" → "Assigned-location overtime: … across 2 locations. Only hours at the assigned location (Office) count …" (it now names the person's own location)
- The overtime rule line on the Timesheet Log and in the report → "80 hrs per 14-day period at the assigned location first, then any location"
- The overtime choice in Pay Settings → "Assigned location first (80 hrs at home location, then any location)"

This applies on screen, in the PDF and in the CSV.
The reports that are about the houses themselves (Hours by House, the house time report) keep the word "house".

## Checked
I opened Namiento's Staff Report and it reads "Home location", "Location worked" and "Hours by location", with no "house" left. Three tests checked the old wording, so I updated them to the new words. All tests pass: 119, 121, 30 and 26.

## Files
ASO_OT_SYSTEM_SQL.html, test-staff-report.js, CHANGES_v125.md. This update also carries v121 to v124 (server.js, STAFF_TIMESHEET_REPORT.md, CHANGES_v121.md to CHANGES_v124.md).
