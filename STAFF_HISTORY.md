# Home location and pay rate changes take effect from a date

## The problem I fixed

Before v127, if I changed a staff member's Primary Location or Pay Rate, the system used the new value on every date, including past pay periods. Under our overtime rule (80 hours at the home location first), the home location decides which hours count toward overtime. So moving someone could change the hours, overtime and pay shown for pay periods already confirmed for payroll, in the Timesheet Log, the Staff Timesheet Report and the Management Report. Only the figures saved on the Payroll & Taxes page stayed the same.

## How it works now

When I change a staff member's **Primary Location** or **Pay Rate** on the Edit Staff form, I also pick the date the change **takes effect from**.

- Shifts before that date keep the old location and the old rate.
- Shifts on or after that date use the new ones.
- Reports for earlier pay periods do not change. The Staff Timesheet Report for an old period shows the home location and pay rate the person had at that time.
- A report that covers the date of a move says so: "Home location changed from Usene House to Gabriella House on 11/22/2026."

The box starts on the first day of the current pay period.

## The rules for the date

- It **cannot be inside a pay period confirmed for payroll.** The form says which periods are confirmed. If a confirmed period really needs a change, an admin first unlocks it on the Payroll & Taxes page (Unlock & Recalculate).
- It **cannot be in the future.** For a move that starts later, I make the change on or after that day.
- It **cannot be before a change already on the record.**

If the date is not allowed, nothing is saved, and a panel explains why and which dates are allowed.

## Where I can see the history

The Edit Staff form lists each person's home location history and pay rate history, with the date of each change. The audit log also records every change with its date ("Location: Usene House → Gabriella House from 11/22/2026").

## Location rate changes

When a location's rate changes and I choose to update the staff assigned there, their pay rate history gets the same date as the location rate change. It is never dated inside a confirmed pay period or before a change already on the record.

## Also fixed: W-4 details were not being saved

The W-4 details on the Edit Staff form (filing status and Steps 3 and 4) were never actually saved on the server. They showed while the page was open but came back blank after a reload, so federal withholding in the Time System always used "single" with no adjustments. They are saved now. **Each staff member's W-4 details need to be entered again once**, because the old ones were never stored. ADP payroll was not affected; it has its own W-4 records.

## What it does not do

- **Moves made before v127 have no date.** The system does not know when they happened, so for those people the current location and rate still apply to every date until the next change. The audit log shows past moves ("Location: … → …" with a date). If needed, a history can be built from those entries. That is a separate step, and I would check each one first.
- Changing a **location's** own pay rate with a backdated "retroactive" date can still change confirmed periods. That works as before and is a separate decision.
- Timesheet-entry users never receive pay rate history or W-4 details from the server. They do see location history, because it decides which houses they enter time for.

## Tests

`node test-staff-history.js` runs 42 checks. The main one: a staff member is moved, and every shift and report before the move must come out exactly the same, with the same hours, overtime and pay. Other checks cover the date rules, the "By house" and Management Report views, and saving to and reading from the real server, including the W-4 details.
