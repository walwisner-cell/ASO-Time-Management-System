// v155 — Taxes & benefits engine. Standalone test: takes computeEmployeeDeductions
// and the federal tables straight from the live HTML, then checks each line
// against ASO's ADP earnings statements (11/08–11/21/2026 and 06/21–07/04/2026)
// used as the guide.
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, 'ASO_OT_SYSTEM_SQL.html'), 'utf8');
function fnSrc(name) {
  const m = html.match(new RegExp('function ' + name + '\\([^)]*\\)\\s*\\{'));
  if (!m) throw new Error(name + ' not found');
  let depth = 0;
  for (let i = m.index + m[0].length - 1; i < html.length; i++) {
    if (html[i] === '{') depth++;
    else if (html[i] === '}' && --depth === 0) return html.slice(m.index, i + 1);
  }
}
function constSrc(name) {
  const a = html.indexOf('const ' + name + ' =');
  let depth = 0, started = false;
  for (let i = a; i < html.length; i++) {
    if (html[i] === '{' || html[i] === '[') { depth++; started = true; }
    else if (html[i] === '}' || html[i] === ']') depth--;
    else if (html[i] === ';' && started && depth === 0) return html.slice(a, i + 1);
  }
}
let _id = 0;
global.genDedId = () => 'd' + (++_id);
global.numFmt = n => Number(n).toFixed(2);
eval([constSrc('FED_TAX_BRACKETS_2026'), constSrc('FED_TAX_BRACKETS_2026_STEP2'), constSrc('FICA_2026'), constSrc('FED_STD_DEDUCTION_OFFSET_2026'), constSrc('FED_PAY_PERIODS_PER_YEAR'), constSrc('DED_TYPES'),
      fnSrc('computeFederalWithholding'), fnSrc('paTaxSetItems'), fnSrc('computeEmployeeDeductions'), fnSrc('dedLineLabel')]
     .map(x => x.replace(/^const (\w+) =/, 'global.$1 =').replace(/^function (\w+)/, 'global.$1 = function $1')).join('\n'));

let passed = 0, failed = 0;
const check = (name, ok) => { ok ? passed++ : failed++; console.log(`  ${ok ? '✓' : '✗'} ${name}`); };
const near = (a, b) => Math.abs(a - b) < 0.005;
const line = (r, type) => r.deductions.find(d => d.type === type);

console.log('November statement (gross $6,576.93, dental + vision $35.16, retirement 3%):\n');
const set = paTaxSetItems();
const nov = computeEmployeeDeductions(set, 6576.93, { filingStatus: 'hoh', preTaxHealth: 35.16, retirePct: 3, localTaxPct: 1 }, 'biweekly');
check('pre-tax insurance $35.16', near(line(nov, 'pretax_health').amount, 35.16));
check('FICA wages = gross − insurance = $6,541.77', near(nov.wages.fica, 6541.77));
check('retirement 3% = $197.30, rounded down like ADP (ADP $197.30)', near(line(nov, 'retirement').amount, 197.30));
check('federal wages = gross − insurance − retirement = $6,344.47', near(nov.wages.federal, 6344.47));
check('Social Security 6.2% = $405.59 (ADP $405.59)', near(line(nov, 'fica_ss').amount, 405.59));
check('Medicare 1.45% = $94.86 (ADP $94.86)', near(line(nov, 'fica_med').amount, 94.86));
check('PA State 3.07% = $200.83 (ADP $200.83)', near(line(nov, 'state_pct').amount, 200.83));
check('Local 1% = $65.42 (ADP $65.42)', near(line(nov, 'local_pct').amount, 65.42));
check('PA UI 0.07% of gross, rounded up = $4.61 (ADP $4.61)', near(line(nov, 'ui_pct').amount, 4.61));
check('federal is worked out on federal wages with the W-4', near(line(nov, 'bracket').amount, Math.round(computeFederalWithholding(6344.47, 'biweekly', { filingStatus: 'hoh' }) * 100) / 100));
check('net = gross − every deduction', near(nov.net, 6576.93 - nov.totalDeductions));
check('pay stub lines show the name only, no percentages ("Social Security", "Local Income Tax")', dedLineLabel(line(nov, 'fica_ss')) === 'Social Security' && dedLineLabel(line(nov, 'local_pct')) === 'Local Income Tax' && dedLineLabel(line(nov, 'retirement')) === 'Retirement (pre-tax)');
check('…an old name with a percentage typed in is cleaned up too ("FICA (7.65%)" → "FICA")', dedLineLabel({ label: 'FICA (7.65%)', type: 'percent', rate: 7.65 }) === 'FICA');

console.log('\nJuly statement (gross $10,576.93, dental + vision $35.16, no retirement yet):\n');
const jul = computeEmployeeDeductions(set, 10576.93, { filingStatus: 'hoh', preTaxHealth: 35.16, localTaxPct: 1 }, 'biweekly');
check('Social Security = $653.59 (ADP $653.59)', near(line(jul, 'fica_ss').amount, 653.59));
check('Medicare = $152.86 (ADP $152.85: ADP rounds on the year-to-date total)', near(line(jul, 'fica_med').amount, 152.86));
check('PA State = $323.63 (ADP $323.63)', near(line(jul, 'state_pct').amount, 323.63));
check('Local = $105.42 (ADP $105.42)', near(line(jul, 'local_pct').amount, 105.42));
check('PA UI = $7.41 (ADP $7.41)', near(line(jul, 'ui_pct').amount, 7.41));
check('no retirement on the profile: $0.00', line(jul, 'retirement').amount === 0);
check('federal wages = $10,541.77 (no retirement)', near(jul.wages.federal, 10541.77));

console.log('\nW-4 Step 2 box (ADP "Higher W/H Table"), IRS 2026 checkbox schedules:\n');
{ const f = (w, st) => computeFederalWithholding(w, 'biweekly', st);
  // HoH checkbox: annual $164,956.22 is in the 35% row from $140,175, base $28,315.50 — no $8,600 offset.
  check('HoH, Step 2 ticked, $6,344.47 a period: (28,315.50 + (164,956.22 − 140,175) × 35%) ÷ 26 = $1,422.65', near(Math.round(f(6344.47, { filingStatus: 'hoh', w4Step2: true }) * 100) / 100, 1422.65));
  check('…unticked it stays on the standard schedule ($945.40)', near(Math.round(f(6344.47, { filingStatus: 'hoh' }) * 100) / 100, 945.40));
  check('Single, Step 2 ticked, $1,000 a period: (26,000 − 14,250) × 12% + 620 = 2,030 ÷ 26 = $78.08', near(Math.round(f(1000, { filingStatus: 'single', w4Step2: true }) * 100) / 100, 78.08));
  check('MFJ, Step 2 ticked, $2,000 a period: (52,000 − 28,500) × 12% + 1,240 = 4,060 ÷ 26 = $156.15', near(Math.round(f(2000, { filingStatus: 'mfj', w4Step2: true }) * 100) / 100, 156.15));
  const hohRows = FED_TAX_BRACKETS_2026_STEP2.hoh.map(r => r[0]);
  check('HoH checkbox table rows match IRS 2026 (12,075 / 20,925 / 45,800 / 64,925 / 112,950 / 140,175 / 332,375)', JSON.stringify(hohRows) === JSON.stringify([0, 12075, 20925, 45800, 64925, 112950, 140175, 332375]));
  const sRows = FED_TAX_BRACKETS_2026_STEP2.single.map(r => r[0]);
  check('Single checkbox table rows match IRS 2026 (8,050 / 14,250 / 33,250 / 60,900 / 108,937.50 / 136,162.50 / 328,350)', JSON.stringify(sRows) === JSON.stringify([0, 8050, 14250, 33250, 60900, 108937.5, 136162.5, 328350]));
  const ok = t => t.every((r, i) => i === 0 || Math.abs(r[2] - (t[i - 1][2] + (r[0] - t[i - 1][0]) * t[i - 1][3])) < 0.01);
  check('every checkbox row\'s base amount follows from the row before (no typing mistakes)', ['single', 'mfj', 'hoh'].every(k => ok(FED_TAX_BRACKETS_2026_STEP2[k])) && ['single', 'mfj', 'hoh'].every(k => ok(FED_TAX_BRACKETS_2026[k]))); }

console.log('\nYear limits (2026):\n');
{ const ss = (ytdW, g) => line(computeEmployeeDeductions(set, g, {}, 'biweekly', { ficaWages: ytdW }), 'fica_ss').amount;
  const med = (ytdW, g) => line(computeEmployeeDeductions(set, g, {}, 'biweekly', { ficaWages: ytdW }), 'fica_med').amount;
  check('Social Security stops at the $184,500 wage base: $180,000 already paid, $10,000 check → 6.2% of $4,500 = $279.00', near(ss(180000, 10000), 279));
  check('…and is $0 once the wage base has been reached', ss(184500, 5000) === 0);
  check('…normal pay well under the base is unchanged ($62.00 on $1,000)', near(ss(20000, 1000), 62));
  check('Additional Medicare 0.9% on wages over $200,000: $195,000 already paid, $10,000 check → $145.00 + $45.00 = $190.00', near(med(195000, 10000), 190));
  check('…fully over: $250,000 already paid, $1,000 check → 2.35% = $23.50', near(med(250000, 1000), 23.5));
  check('…no year-to-date given: plain 1.45%', near(med(0, 1000), 14.5)); }

console.log('\nEveryone else:\n');
const plain = computeEmployeeDeductions(set, 1000, { filingStatus: 'single' }, 'biweekly');
check('hourly DSP with no benefits: wages unchanged, local uses the 1% default', near(plain.wages.federal, 1000) && near(line(plain, 'local_pct').amount, 10) && line(plain, 'pretax_health').amount === 0);
const own = computeEmployeeDeductions(set, 1000, { localTaxPct: 1.5 }, 'biweekly');
check('a staff member\'s own local rate (1.5%) wins over the default', near(line(own, 'local_pct').amount, 15) && line(own, 'local_pct').rate === 1.5);
const old = computeEmployeeDeductions([{ label: 'FICA', type: 'percent', value: 7.65 }, { label: 'Fed', type: 'bracket', value: 0 }, { label: 'Union', type: 'flat', value: 12.5 }], 1000, { filingStatus: 'single' }, 'biweekly');
check('older lists still work the same: 7.65% of gross, federal brackets, flat $', near(old.deductions[0].amount, 76.5) && near(old.deductions[1].amount, Math.round(computeFederalWithholding(1000, 'biweekly', { filingStatus: 'single' }) * 100) / 100) && near(old.deductions[2].amount, 12.5));
const tiny = computeEmployeeDeductions(set, 20, { preTaxHealth: 35.16 }, 'biweekly');
check('insurance never takes more than the gross pay', near(line(tiny, 'pretax_health').amount, 20) && tiny.wages.fica === 0);
{ const ov = computeEmployeeDeductions(set, 6576.93, { preTaxHealth: 35.16, stateTaxOverride: 200.83, localTaxOverride: 65.42 }, 'biweekly');
  check('State tax override "200.83 Flat" withholds exactly $200.83', near(line(ov, 'state_pct').amount, 200.83));
  check('Local tax override "65.42 Flat" withholds exactly $65.42', near(line(ov, 'local_pct').amount, 65.42));
  const no = computeEmployeeDeductions(set, 6576.93, { preTaxHealth: 35.16 }, 'biweekly');
  check('…with no override the state tax is worked out at 3.07% ($200.83 here too)', near(line(no, 'state_pct').amount, 200.83)); }
check('all ten deduction types are offered', Object.keys(DED_TYPES).length === 10);

console.log('\nSaved on the server:\n');
const srv = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8');
check('preTaxHealth, retirePct, localTaxPct and w4Step2 are kept with the staff record', /STAFF_EXTRA_KEYS = \[[^\]]*'preTaxHealth', 'retirePct', 'localTaxPct', 'w4Step2'/.test(srv));
check('…and checked (insurance $0–100,000, retirement 0–100%, local 0–10%)', /local tax rate must be a number from 0 to 10%/.test(srv) && /retirement 0 to 100%/.test(srv));
check('…and hidden from supervisors who only enter time', /w4Step4c, w4Step2, preTaxHealth, retirePct, localTaxPct, [\w, ]*\.\.\.s/.test(srv));
check('…the Step 2 box must be yes or no', /W-4 Step 2 setting must be yes or no/.test(srv));
check('state and local tax overrides are kept, checked and hidden from supervisors who only enter time', /'address', 'stateTaxOverride', 'localTaxOverride'\]/.test(srv) && /tax override must be a dollar amount/.test(srv) && /address, stateTaxOverride, localTaxOverride, \.\.\.s/.test(srv));
check('the mailing address is kept with the staff record, checked, and hidden from supervisors who only enter time', /'w4Step2', 'address'[,\]]/.test(srv) && /mailing address is not in the right form/.test(srv) && /localTaxPct, address, [\w, ]*\.\.\.s/.test(srv));

console.log('\nPay stub (earnings statement) lines:\n');
eval([fnSrc('stubEarningsLines')].map(x => x.replace(/^function (\w+)/, 'global.$1 = function $1')).join('\n'));
{ const L = stubEarningsLines([{ location: 'Usene House', rate: 18.5, wk1Reg: 40, wk2Reg: 32, wk1OT: 0, wk2OT: 2, regPay: 1406, holPrem: 74, holPremHrs: 8, otPay: 55.5, holHrs: 0 },
                                { payType: 'salary', regPay: 6576.93 }]);
  check('regular pay shows without the holiday extra: 72 hrs, $1,332.00', L[0].desc === 'Regular \u2014 Usene House' && L[0].hours === 72 && near(L[0].amount, 1332));
  check('holiday premium on its own line: 8 hrs at $9.25 = $74.00', L[1].desc.startsWith('Holiday premium') && near(L[1].rate, 9.25) && near(L[1].amount, 74));
  check('overtime at 1.5 × the rate ($27.75)', L[2].desc === 'Overtime \u2014 Usene House' && near(L[2].rate, 27.75) && near(L[2].amount, 55.5));
  check('salaried staff get a "Salary" line (they had no earnings line before)', L[3].desc === 'Salary' && near(L[3].amount, 6576.93) && L[3].hours === null); }
check('deductions laid out like ADP: "Statutory Deductions" and "Voluntary Deductions", this period negative, year to date plain, pre-tax marked *', /dedRows\('Statutory Deductions'/.test(html) && /dedRows\('Voluntary Deductions'/.test(html) && /ded\('Statutory Deductions'/.test(html) && /l\.amount \? '-' \+ n2\(l\.amount\)/.test(html) && /l\.pretax \? '\*' : ''/.test(html));
check('…followed by a Net Pay line, on screen and in the PDF', /<td>Net Pay<\/td>/.test(html) && /doc\.text\('Net Pay'/.test(html));
check('two-column statement: Earnings on the left, "Other Benefits and Information" and "Important Notes" on the right', /Other Benefits and Information/.test(html) && /Important Notes/.test(html) && /ps-cols/.test(html));
check('tax set-up block like ADP: Taxable Filing Status, Exemptions/Allowances, Tax Override (Federal Addnl, State/Local Flat), masked Social Security Number', /Taxable Filing Status:/.test(html) && /'Higher W\/H Table' : 'Standard'/.test(html) && /Exemptions\/Allowances:/.test(html) && /Tax Override:/.test(html) && /' Addnl'/.test(html) && /' Flat'/.test(html) && /Social Security Number: XXX-XX-XXXX/.test(html));
eval(fnSrc('staffAddressLines').replace(/^function (\w+)/, 'global.$1 = function $1'));
check('address lines: "668 Kadar Drive" / "West Chester, PA 19382-8124"', JSON.stringify(staffAddressLines({ address: { street: '668 Kadar Drive', city: 'West Chester', state: 'PA', zip: '19382-8124' } })) === JSON.stringify(['668 Kadar Drive', 'West Chester, PA 19382-8124']));
check('…no address on file shows just the name', staffAddressLines({}).length === 0 && staffAddressLines({ address: null }).length === 0);
check('…the name and address print on the stub and the PDF', /D\.address\.map\(esc\)/.test(html) && /\[D\.name, \.\.\.D\.address\]/.test(html));
check('the staff edit form has Street, City, State and ZIP code', /id="staff-edit-addr-street"/.test(html) && /id="staff-edit-addr-city"/.test(html) && /id="staff-edit-addr-state"/.test(html) && /id="staff-edit-addr-zip"/.test(html));
check('…a bad state or ZIP is stopped before saving', /address state must be a 2-letter code/.test(html) && /ZIP code must be 5 digits/.test(html));

eval([constSrc('TAX_DED_TYPES'), fnSrc('isTaxLine')].map(x => x.replace(/^const (\w+) =/, 'global.$1 =')).map(x => x.replace(/^function (\w+)/, 'global.$1 = function $1')).join('\n'));
check('older lists: "FICA", "State Withholding" and "Federal Withholding" count as taxes on the stub', isTaxLine({ label: 'FICA', type: 'percent' }) && isTaxLine({ label: 'State Withholding', type: 'percent' }) && isTaxLine({ label: 'Federal Withholding', type: 'percent' }));
check('…a union fee or "Health Insurance" stays under deductions', !isTaxLine({ label: 'Union dues', type: 'flat' }) && !isTaxLine({ label: 'Health Insurance', type: 'flat' }) && !isTaxLine({ label: 'Pre-Tax Insurance', type: 'pretax_health' }));
check('the stub\'s basis of pay comes from this payroll, not today\'s profile', /as paid in this payroll/.test(html));
check('the stub is shielded from the app\'s own table styles', /\.ps th,\.ps td\{color:#000/.test(html));

check('salaried and external staff: clock-ins are never paid by the hour on top of their own pay row', /staffMember\.payType === 'salary' \|\| staffMember\.payType === 'external'\)\) \{[\s\S]{0,200}return;/.test(html));
check('…their clock-in hours still show as "Hours worked" on the stub', /hoursWorked: Math\.round\(\(hoursOnly\[s\.id \+ '\|salaryHours'\]/.test(html) && /rows\.reduce\(\(t, r\) => t \+ \(Number\(r\.hoursWorked\) \|\| 0\), 0\)/.test(html));
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
