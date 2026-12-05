# v142 — The break is for Office shifts only

## What I changed

The 30-minute unpaid break now only ever comes off shifts **at the Office**. That applies to temporary staff too.

- **Everyone except temporary staff:** unchanged. The break comes off weekday (Mon–Fri) Office shifts of 5 hours or more.
- **Temporary staff, box ticked:** the break comes off their weekday Office shifts of 5 hours or more. It never comes off their shifts at the houses.
- **Temporary staff, box unticked:** no break at all, not even at the Office.
- **Shifts at the houses:** never have a break taken off, for anyone.

The tick box now reads "Take the unpaid Office break off (Office shifts only, Mon–Fri, 5+ hours)".

The preview and messages call it the "Office break" for everyone, for example "= 7.5 hrs (8 hrs − 30 min Office break)".

In v141, a temporary staff member with the box ticked lost the break at any location. That was wrong. Nothing else changed.

## Tests

`node test-temp-staff.js`: 20 passed. The checks show that:
- a ticked temp at the Office loses 30 minutes, but not at a house
- there is no break on a Saturday, under 5 hours, or with the box unticked
- there is no break on an older record
- Office staff are unchanged
- paid hours are 7.50 at the Office and 8.00 at a house

I also checked it in a browser. For a ticked temp, an Office shift on Monday from 9 AM to 5 PM shows "= 7.5 hrs (8 hrs − 30 min Office break)" and saves 7.5 hours. The same shift at Serah House stays at 8 hours.
