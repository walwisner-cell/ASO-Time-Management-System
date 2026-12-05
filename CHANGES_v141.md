# v141 — Temporary staff, with a choice about the break

> **Changed in v142:** the break only ever applies to Office shifts. See CHANGES_v142.md. The part below about "at any location" no longer applies.

## What I added

**1. A new staff type: Temporary.**

Add Staff and Edit Staff now offer **Temporary (temp staff)** as a Staff Type, alongside Full-Time, Part-Time and PRN.

**2. A tick box for the break, for each temporary staff member.**

When the Staff Type is Temporary, a tick box appears: **"Take the unpaid break off weekday shifts (Mon–Fri, 5+ hours)."**
- **Ticked:** the break comes off their weekday shifts of 5 hours or more, at any location, the Office included. Weekends never have a break taken off. The break is the same length as the Office break, 30 minutes unless changed in Pay Settings, and the 5-hour threshold is the meal break threshold in Pay Settings.
- **Not ticked:** no break is taken off their shifts, even at the Office.
- **Everyone else** keeps the Office rule exactly as before: weekday Office shifts of 5+ hours.

The break comes off when a shift is entered or edited (Add Shift, Edit Shift, the hours preview), the same way the Office break works. For example: "= 7.5 hrs (8 hrs − 30 min break)". Shifts already entered do not change by themselves.

For the current pay period, the yellow box on the Timesheet Log also offers to take the break off any entered shift that should have had it, including temporary staff with the box ticked.

Changing the Staff Type or the tick box goes in the audit log, for example "Break taken off weekday shifts: yes (new shifts from now on)".

**3. A Temporary staff group in the Management Report.**

The **Staff group** choice has a new group, **Temporary staff**, and temporary staff are no longer counted in the DSP or Office report. Today no one is Temporary, so the DSP and Office reports do not change.

**server.js:** the break setting is saved with the staff record, in the same place as the W-4 details. It must be yes or no.

## Tests

- `node test-temp-staff.js` (new): 19 passed. It covers:
  - the break with the box ticked, at a house and at the Office
  - no break on Saturday, or under 5 hours
  - no break with the box unticked, even at the Office
  - older records
  - full-time and Office staff unchanged
  - paid hours: 8.00 → 7.50
  - break set to 0 in Pay Settings
  - the report group
  - both forms
- `node test-staff-history.js`: 51 passed. The 4 new checks cover saving the setting, getting it back after a reload, unticking it, and refusing a value that is not yes or no.

I also checked it in a browser:
- **Add Staff:** the box appears only for Temporary, and it saves.
- **Add Shift:** a Monday 6 AM – 2 PM shift at Serah House for a ticked temp shows "= 7.5 hrs (8 hrs − 30 min break)" and saves 7.5 hours with a 30-minute break.
- **Edit Staff:** the box shows as ticked; I unticked it, and it stays unticked after a reload.
- **Audit log:** the change is recorded.
- **Management Report:** "Temporary staff" is in the Staff group list.
