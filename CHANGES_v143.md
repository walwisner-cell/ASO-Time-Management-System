# v143 — Choose the Office break on each shift

## What I added

**Add Shift** and **Correct Shift** now have a tick box: **"Take the 30-minute Office break off"**. It uses the number of minutes set in Pay Settings.

- **When you see it.** It only appears when the location is the **Office**, because the break is for the Office only. For a house it is hidden, and no break is ever taken off there.
- **How it starts.** It starts ticked or unticked by the rule. For example, it is ticked on a weekday Office shift of 5 hours or more. For temporary staff it follows their own setting.
- **Changing it.** You can untick it, or tick it on a shift the rule would leave alone, such as a Saturday. Your choice stays until you change the staff member, the location or the date. It goes back to the rule after you add the shift.
- **The preview** shows what will be saved:
  - "= 7.5 hrs (8 hrs − 30 min Office break)"
  - "= 8 hrs (no Office break — your choice)"
  - "… · your choice" when you ticked it against the rule
- **Correct Shift** opens with the box set the way that shift was saved, so opening and saving a shift does not change its break.
- **The audit log** records the choice:
  - "no Office break, by choice"
  - "Office break taken off by choice"
  - "Office break: none → 30 min"
- **No reminders after you say no.** If you untick the break on a shift that would normally have it, the yellow "take the break off" box on the Timesheet Log no longer offers to take it off, and the Management Report does not list it as missing.

Nothing else changed. The setting is saved with the shift. There are no changes to server.js or the database.

## Tests

`node test-temp-staff.js`: 26 passed. The 6 new checks show:
- ticking adds the break on a Saturday
- unticking removes it on a weekday
- ticking does nothing at a house
- no choice means the rule decides
- a shift shorter than the break gets none
- both forms have the box

I also checked it in a browser with a full-time staff member at the Office on a Monday, 9 AM – 5 PM:
- **Ticked by the rule:** the preview showed 7.5.
- **Unticked:** "= 8 hrs (no Office break — your choice)". Saved as 8.00, with the audit entry "no Office break, by choice". The yellow box did not list it.
- **Saturday:** unticked by the rule; ticking it showed 7.5 "· your choice".
- **At Serah House:** the box was hidden.
- **Correct Shift:** opened unticked. I ticked it and saved: 7.50, with the audit entry "Office break: none → 30 min". It was still 7.50 after a reload.
