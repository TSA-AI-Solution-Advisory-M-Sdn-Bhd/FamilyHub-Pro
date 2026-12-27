import { Bill, Cp500, IncomeData, IncomeKind, IncomeOrigin, MonthlyIncome, TaxReturn } from '../../types';
import { INCOME_KINDS, coveredByEa, employerKey, originOf } from '../income';
import { Rates, convert, formatMoney, inRinggit } from '../rates';
import { joinText, t } from '../i18n';
import { DIVIDEND_FREE, DIVIDEND_RATE, REBATE, REBATE_MAX_INCOME, SPOUSE_RELIEF, TaxYear, allFields, halfClaim } from './rules';

export const EMPTY_RETURN: TaxReturn = { assessment: 5, values: {}, receipts: [], excludedBillIds: [] };

/** A figure the app worked out by itself, from data entered on other pages */
export interface AutoAmount {
  field: string;
  amount: number;
  source: string;
  /** Bills are added to typed amounts. Everything else gives way to a typed amount. */
  origin: 'bill' | 'record' | 'estimate' | 'instalments';
  billId?: string;
  date?: string;
}

/** Everything outside the return that can fill it in */
export interface AutoSources {
  bills: Bill[];
  /** Usual income a month, for the months without a record */
  monthly: MonthlyIncome[];
  rates: Rates | null;
  income: IncomeData;
  cp500?: Cp500;
}

/** One line of the form */
export interface FormLine {
  code: string;
  label: string;
  amount: number;
  total?: boolean;
  /** A number of things, not ringgit */
  count?: boolean;
  /** A subtotal worked out by LHDN's form, so there is nothing to type */
  computed?: boolean;
}

export interface Relief { entered: number; claimed: number; cap: number }

export interface TaxResult {
  sections: { title: string; lines: FormLine[] }[];
  reliefs: Record<string, Relief>;
  amounts: Record<string, number>; // Final amount of each field: typed + receipts + automatic
  aggregateIncome: number;
  totalRelief: number;
  chargeableIncome: number;
  taxCharged: number;
  paid: number;
  /** Above zero: still to pay. Below zero: refund. */
  balance: number;
  /** From profit to taxable business income, in a few lines. Empty on Form BE. */
  business: { label: string; amount: number }[];
  /** Rate on the next ringgit earned, in % */
  topRate: number;
  checks: { urgent: boolean; text: string }[];
}

export const formatRM = (amount: number, cents = false) =>
  `RM${Math.abs(amount).toLocaleString('en-MY', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 })}`;

const RECORD_FIELD: Record<IncomeKind, string> = {
  salary: 'employment', ea: 'employment', business: 'bizSales', rent: 'rent', dividend: 'dividends', other: 'otherIncome',
};

/** The field an income goes into, or null when Malaysia does not tax it */
const fieldOf = (income: { kind: IncomeKind; origin?: IncomeOrigin }): string | null => {
  const origin = originOf(income);
  if (origin === 'malaysia') return RECORD_FIELD[income.kind];
  if (origin === 'untaxed-abroad') return income.kind === 'business' ? 'foreignBusiness' : 'foreignIncome';
  return null;
};

const recordsOf = (year: number, income: IncomeData) => {
  const all = income.records.filter(record => record.period.startsWith(String(year)));
  const covered = coveredByEa(all);
  const counted = all.filter(record => !covered.has(record.id));
  return { all, counted, taxed: counted.filter(record => fieldOf(record) && inRinggit(record) !== null) };
};

const rateText = (rate: number) => rate.toLocaleString('en-MY', { maximumSignificantDigits: 5 });

/** Fills the form from income records, the monthly income on My Profile, paid internet bills and CP500 payments */
export const autoAmounts = (year: number, taxReturn: TaxReturn, { bills, monthly, rates, income, cp500 }: AutoSources): AutoAmount[] => {
  const { all, taxed } = recordsOf(year, income);

  const fromRecords = taxed.flatMap(record => {
    const name = joinText(record.source || t(INCOME_KINDS[record.kind].label), record.period);
    const source = record.currency === 'MYR' ? name : t('{income}: {amount} at {rate}', {
      income: name, amount: formatMoney(record), rate: rateText(record.rate!.value),
    });
    const amounts: [string, number][] = [
      [fieldOf(record)!, record.amount], ['epf', record.epf], ['socso', record.socso], ['pcb', record.pcb], ['zakat', record.zakat],
    ];
    return amounts.filter(([, amount]) => amount > 0)
      .map(([field, amount]): AutoAmount => ({ field, amount: inRinggit({ ...record, amount })!, source, origin: 'record' }));
  });
  const employers = new Set(taxed.filter(record => fieldOf(record) === 'employment').map(record => employerKey(record.source)));
  if (employers.size > 1) employers.delete(''); // Payslips without a name are most likely from one of the others
  if (employers.size) fromRecords.push({ field: 'employers', amount: employers.size, source: t('your income records'), origin: 'record' });

  // Months without a record get the usual income, until the user types a figure
  const estimates = monthly.flatMap((line): AutoAmount[] => {
    const field = fieldOf(line);
    const known = all.filter(record => fieldOf(record) === field && record.currency === line.currency);
    const months = known.some(record => record.period.length === 4) ? 0 : 12 - new Set(known.map(record => record.period)).size;
    const rate = convert(rates, { amount: 1, currency: line.currency }, 'MYR');
    if (!field || !months || !(line.amount > 0) || rate === null) return [];
    const source = line.currency === 'MYR' ? `${formatMoney(line)} × ${months}` : t('{income} at {rate}', { income: `${formatMoney(line)} × ${months}`, rate: rateText(rate) });
    return [{ field, amount: Math.round(line.amount * months * rate * 100) / 100, source, origin: 'estimate' }];
  });

  const instalments = Object.values(cp500?.paid ?? {}).reduce((sum, amount) => sum + amount, 0);
  const fromCp500: AutoAmount[] = instalments ? [{ field: 'cp500', amount: instalments, source: t('instalments marked as paid'), origin: 'instalments' }] : [];

  const fromBills = bills
    .filter(bill => bill.type === 'internet' && bill.isPaid && bill.currency === 'MYR'
      && bill.dueDate.startsWith(String(year)) && !taxReturn.excludedBillIds.includes(bill.id))
    .map((bill): AutoAmount => ({
      field: 'lifestyle', amount: Number(bill.amount) || 0, source: bill.title || t('Internet bill {date}', { date: bill.dueDate }), origin: 'bill', billId: bill.id, date: bill.dueDate,
    }));

  return [
    ...[...fromRecords, ...estimates, ...fromCp500].filter(item => taxReturn.values[item.field] === undefined),
    ...fromBills,
  ];
};

/** What to check about the income of a year */
export const incomeNotes = (year: number, { monthly, rates, income }: Pick<AutoSources, 'monthly' | 'rates' | 'income'>): TaxResult['checks'] => {
  const { counted } = recordsOf(year, income);
  const notes: TaxResult['checks'] = [];
  if (counted.some(record => record.kind === 'ea') && counted.some(record => record.kind === 'salary' && originOf(record) === 'malaysia')) {
    notes.push({ urgent: true, text: t('Your {year} income has an EA form and payslips from differently named employers. If it is the same job, delete the payslips on My Profile: the EA form already includes them.', { year }) });
  }

  const withoutRate = [
    ...counted.filter(record => fieldOf(record) && inRinggit(record) === null),
    ...monthly.filter(line => fieldOf(line) && line.amount > 0 && convert(rates, line, 'MYR') === null),
  ];
  if (withoutRate.length) {
    const currencies = joinText(...new Set(withoutRate.map(item => item.currency)));
    notes.push({ urgent: true, text: t('Income in {currencies} is missing here because its exchange rate has not loaded. Connect to the internet, or type a rate on My Profile.', { currencies }) });
  }

  const exempt = counted.filter(record => originOf(record) === 'taxed-abroad');
  if (exempt.length) {
    const amount = exempt.reduce((sum, record) => sum + (inRinggit(record) ?? 0), 0);
    notes.push({ urgent: false, text: t('{amount} earned and taxed abroad is left out as exempt. Report it in the part of the form for exempt foreign income, and keep the foreign tax papers.', { amount: formatRM(amount) }) });
  }
  if (counted.some(record => originOf(record) === 'kept-abroad')) {
    notes.push({ urgent: false, text: t('Income that stays abroad is not taxed. Change its record on My Profile when you bring the money to Malaysia.') });
  }
  if (counted.some(record => fieldOf(record) && record.currency !== 'MYR' && inRinggit(record) !== null)) {
    notes.push({ urgent: false, text: t('Amounts in other currencies are changed to ringgit at the rate saved with each income record. Keep proof of the rate with your papers.') });
  }
  return notes;
};

/** Progressive tax, with the two parts the form asks for (B17a and B17b) */
export const bandTax = (income: number, bands: TaxYear['bands']) => {
  let first = 0; // Tax on all full bands below
  let floor = 0;
  for (const [top, rate] of bands) {
    if (income <= top) return { floor, first, rest: (income - floor) * rate / 100, rate };
    first += (top - floor) * rate / 100;
    floor = top;
  }
  throw new Error('The last tax band must have no upper limit');
};

const EXPENSES = ['bizInterest', 'bizSalaries', 'bizRent', 'bizContract', 'bizCommission', 'bizBadDebts', 'bizTravel', 'bizRepairs', 'bizPromotion', 'bizOther'];
const BUSINESS_INCOME = ['bizSales', 'bizOtherIncome', 'otherBusiness', 'partnership', 'foreignBusiness'];

/** Part N of Form B, worksheet HK-1 and items B1 to B6 */
const computeBusiness = (rules: TaxYear, value: (id: string) => number) => {
  const names = new Map(rules.business.flatMap(group => group.fields).map(field => [field.id, field]));
  const line = (id: string): FormLine => ({ code: names.get(id)!.code, label: names.get(id)!.label, amount: value(id), count: names.get(id)!.kind === 'count' });
  const total = (code: string, label: string, amount: number): FormLine => ({ code, label, amount, total: true, computed: true });
  const step = (code: string, label: string, amount: number): FormLine => ({ code, label, amount, computed: true });

  // The profit and loss account
  const costOfSales = value('bizOpeningStock') + value('bizPurchases') - value('bizClosingStock');
  const grossProfit = value('bizSales') - costOfSales;
  const expenses = EXPENSES.reduce((sum, id) => sum + value(id), 0);
  const netProfit = grossProfit + value('bizOtherIncome') - expenses;

  // From profit to statutory income
  const adjusted = netProfit + value('bizDisallowed');
  const allowancesUsed = Math.min(value('bizAllowances'), Math.max(0, adjusted));
  const statutory = Math.max(0, adjusted) - allowancesUsed;
  const loss = Math.max(0, -adjusted) + value('otherLoss');
  const used = [...EXPENSES, 'bizSales', 'bizOtherIncome', 'bizPurchases', 'bizOpeningStock'].some(id => value(id) > 0);

  const own = statutory + value('otherBusiness');
  const all = own + value('partnership') + value('foreignBusiness');
  const lossForward = Math.min(value('lossForward'), all);
  const allowancesLeft = value('bizAllowances') - allowancesUsed;
  return {
    used, loss, allowancesLeft,
    summary: [
      { label: t('Net profit'), amount: netProfit },
      { label: t('Taxable income of this business'), amount: statutory },
      { label: t('All business income after losses'), amount: all - lossForward },
      ...(loss ? [{ label: t('Loss this year'), amount: loss }] : []),
    ],
    income: all - lossForward,
    costs: expenses + costOfSales,
    lossForwardLeft: value('lossForward') - lossForward,
    account: !used ? [] : [
      line('bizSales'), line('bizOpeningStock'), line('bizPurchases'), line('bizClosingStock'),
      step('N7', t('Cost of sales'), costOfSales), total('N8', t('Gross profit or loss'), grossProfit),
      line('bizOtherIncome'), ...EXPENSES.map(line), step('N25', t('Total expenses'), expenses),
      total('N26', t('Net profit or loss'), netProfit), line('bizDisallowed'),
    ],
    worksheet: !used ? [] : [
      step('N26', t('Net profit or loss'), netProfit), step('F1', t('Add: expenses not allowed'), value('bizDisallowed')),
      total(adjusted < 0 ? 'H' : 'G', adjusted < 0 ? t('Adjusted loss') : t('Adjusted income'), Math.abs(adjusted)),
      step('J4', t('Less: capital allowances used'), allowancesUsed), total('J5', t('Taxable (statutory) income'), statutory),
    ],
    lines: [
      { code: 'B1', label: t('Business income in Malaysia'), amount: own },
      { code: 'B1a', label: t('Number of businesses'), amount: value('businesses') || Number(used) + Number(value('otherBusiness') > 0), count: true },
      line('partnership'), line('partnerships'), line('foreignBusiness'),
      total('B4', t('All business income'), all),
      { code: 'B5', label: t('Business losses from earlier years'), amount: lossForward },
      total('B6', t('Business income after losses'), all - lossForward),
    ] as FormLine[],
  };
};

export const computeTax = (rules: TaxYear, taxReturn: TaxReturn, auto: AutoAmount[], notes: TaxResult['checks'] = []): TaxResult => {
  const { assessment } = taxReturn;
  const { form, item } = rules;
  const joint = assessment === 1 || assessment === 2;
  const spouseRelief = joint || assessment === 4;

  // --- What was entered ---
  const amounts: Record<string, number> = {};
  const add = (field: string, amount: number) => { amounts[field] = (amounts[field] || 0) + (Number(amount) || 0); };
  Object.entries(taxReturn.values).forEach(([field, amount]) => add(field, amount));
  taxReturn.receipts.forEach(receipt => add(receipt.field, receipt.amount));
  auto.forEach(item => add(item.field, item.amount));
  const cents = (id: string) => Math.max(0, Math.round((amounts[id] || 0) * 100) / 100);
  const value = (id: string) => Math.floor(cents(id)); // The form takes whole ringgit

  // --- Business (Form B: part N, worksheet HK-1, then B1 to B6) ---
  const business = form === 'B' ? computeBusiness(rules, value) : null;

  // --- Income (B1 to B6 of Form BE) ---
  const aboveFree = (id: string) => Math.max(0, value(id) - DIVIDEND_FREE);
  const dividends = aboveFree('dividends');
  const llpProfit = rules.income.some(field => field.id === 'llpProfit') ? aboveFree('llpProfit') : 0;
  const incomeLines: FormLine[] = rules.income
    .map(field => ({
      code: field.code,
      count: field.kind === 'count',
      label: field.id === 'dividends' ? t('Malaysian dividends above RM100,000') : field.id === 'llpProfit' ? t('LLP profit above RM100,000') : field.label,
      amount: field.id === 'dividends' ? dividends : field.id === 'llpProfit' ? llpProfit : value(field.id),
    }));
  const aggregateIncome = (business?.income ?? 0) + incomeLines.reduce((sum, line) => sum + (line.count ? 0 : line.amount), 0);
  const lossUsed = Math.min(business?.loss ?? 0, aggregateIncome); // This year's loss counts against all income

  // --- Donations (F1 to F8) ---
  const tenPercent = ['giftApproved', 'giftSports', 'giftNational', 'giftWakaf'];
  const f2Entered = tenPercent.reduce((sum, id) => sum + value(id), 0);
  const f2 = Math.min(f2Entered, Math.floor(aggregateIncome * 0.1));
  const donationLines: FormLine[] = rules.donations.map(field => ({
    code: field.code, label: field.label, amount: Math.min(value(field.id), field.limit ?? Infinity),
  }));
  const donations = f2 + rules.donations.filter(field => !tenPercent.includes(field.id))
    .reduce((sum, field) => sum + Math.min(value(field.id), field.limit ?? Infinity), 0);

  const ownIncome = Math.max(0, aggregateIncome - lossUsed - donations);
  const spouseIncome = joint ? value('spouseTotal') : 0;
  const totalIncome = ownIncome + spouseIncome;

  // --- Reliefs (G1 to G23) ---
  const reliefs: Record<string, Relief> = {};
  const reliefLines: FormLine[] = [{ code: item('G1'), label: t('Yourself and dependent relatives'), amount: rules.selfRelief, computed: true }];

  for (const group of rules.reliefs) {
    let cap = group.cap;
    let entered = group.fields.reduce((sum, field) => sum + (field.kind === 'money' ? value(field.id) : 0), 0);
    let claimed: number;

    if (group.id === 'G4') {
      claimed = entered = value('disabledSelf') ? cap : 0;
    } else if (group.id === 'G14') {
      if (spouseRelief) entered = cap;
      claimed = Math.min(entered, cap);
    } else if (group.id === 'G15') {
      claimed = entered = value('disabledSpouse') && spouseRelief ? cap : 0;
    } else if (group.id === 'G17') {
      // Voluntary EPF first fills the RM4,000 for EPF; what is left over shares
      // the RM3,000 with life insurance (Form BE notes, G17, examples 1 to 4)
      const epf = Math.min(4_000, value('epf') + value('epfVoluntary'));
      const spareVoluntary = value('epfVoluntary') - Math.max(0, epf - value('epf'));
      const insurance = Math.min(3_000, value('lifeInsurance') + spareVoluntary);
      claimed = epf + insurance;
      reliefLines.push(
        { code: item('G17(i)'), label: t('Life insurance or voluntary EPF'), amount: insurance },
        { code: item('G17(ii)'), label: t('EPF or approved scheme'), amount: epf },
      );
    } else {
      if (group.id === 'G22' && value('housingAbove500k')) cap = 5_000;
      claimed = Math.min(cap, group.fields.reduce((sum, field) =>
        sum + (field.kind === 'money' ? Math.min(value(field.id), field.limit ?? Infinity) : 0), 0));
    }

    reliefs[group.id] = { entered, claimed, cap };

    // Groups with several items on the form list each one before the total
    const items = group.fields.filter(field => field.kind === 'money');
    if (items.length > 1 && group.id !== 'G17') {
      items.forEach(field => reliefLines.push({ code: field.code, label: field.label, amount: Math.min(value(field.id), field.limit ?? Infinity) }));
    }
    reliefLines.push({ code: group.code, label: t('{relief} (limit {amount})', { relief: group.title, amount: formatRM(cap) }), amount: claimed, computed: items.length > 1 });

    if (group.id === 'G15') {
      let children = 0;
      rules.children.forEach(child => {
        const amount = child.amount * (value(child.id) + value(halfClaim(child.id)) / 2);
        children += amount;
        reliefLines.push({ code: child.code, label: t('Children: {child}', { child: child.label }), amount });
      });
      reliefs.G16 = { entered: children, claimed: children, cap: Infinity };
    }
  }
  const totalRelief = rules.selfRelief + Object.values(reliefs).reduce((sum, relief) => sum + relief.claimed, 0);
  const chargeableIncome = Math.max(0, totalIncome - totalRelief);

  // --- Tax (B15 to B19) ---
  // Dividends (and LLP profit) are taxed at 2% on their share of chargeable income
  const aggregateWithSpouse = aggregateIncome + (joint ? value('spouseAggregate') : 0);
  const share = (amount: number) => (aggregateWithSpouse > 0 ? Math.round(Math.min(1, amount / aggregateWithSpouse) * chargeableIncome) : 0);
  const dividendPart = share(dividends + (joint ? value('spouseDividends') : 0));
  const llpPart = share(llpProfit);
  const ordinaryPart = Math.max(0, chargeableIncome - dividendPart - llpPart);
  const flatTax = (dividendPart + llpPart) * DIVIDEND_RATE;
  const band = bandTax(ordinaryPart, rules.bands);
  const totalTax = flatTax + band.first + band.rest;

  // --- Rebates and payments (B20 to B28) ---
  const lowIncome = chargeableIncome <= REBATE_MAX_INCOME;
  const selfRebate = lowIncome ? REBATE : 0;
  const spouseRebate = lowIncome && spouseRelief ? REBATE : 0;
  const rebates = selfRebate + spouseRebate + cents('umrahLevy') + cents('zakat');
  const taxCharged = Math.max(0, totalTax - rebates);
  const foreignTax = Math.min(cents('foreignTax'), taxCharged);
  const paid = cents('pcb') + cents('cp500') + cents('agentTax');
  const balance = Math.round((taxCharged - cents('s110') - foreignTax - paid) * 100) / 100;

  // --- Things to look at before filing ---
  const checks: TaxResult['checks'] = [];
  const urgent = (text: string) => checks.push({ urgent: true, text });
  const info = (text: string) => checks.push({ urgent: false, text });
  checks.push(...notes);
  const estimated = allFields(rules).filter(field => auto.some(entry => entry.origin === 'estimate' && entry.field === field.id));
  if (estimated.length) {
    estimated.forEach(field => urgent(field.id === 'employment'
      ? t('{field}: partly or fully an estimate from your monthly income. Replace it with the total on your EA form.', { field: field.label })
      : t('{field}: partly or fully an estimate from your monthly income. Replace it with the real total.', { field: field.label })));
  } else if (!aggregateIncome && !business?.loss) {
    urgent(form === 'B' ? t('Enter your income: your business sales and expenses, and any salary.') : t('Enter your income. Employees find it on the EA form from their employer.'));
  }
  if (form === 'BE' && BUSINESS_INCOME.some(id => value(id) > 0)) {
    urgent(t('You entered business income, which Form BE leaves out. Choose Form B above the form.'));
  }
  if (business) {
    if (value('bizSales') && !business.costs) urgent(t('No business expenses yet. Without them the tax looks too high.'));
    if (business.lossForwardLeft) info(t('Earlier business losses of {amount} cannot be used this year. Carry them forward, up to 10 years after the loss.', { amount: formatRM(business.lossForwardLeft) }));
    if (business.loss > lossUsed) info(t('{amount} of this year’s business loss is left to carry forward.', { amount: formatRM(business.loss - lossUsed) }));
    if (business.allowancesLeft) info(t('Capital allowances of {amount} are left to carry forward.', { amount: formatRM(business.allowancesLeft) }));
    if (value('lossForward')) info(t('Part M1 of Form B asks for earlier losses by the year they were made. Have your last return ready.'));
    if (business.used) info(t('Part N of Form B also asks for the balance sheet of your main business (N28 to N50). This form does not cover it.'));
  }
  if (value('employment') && !value('epf') && !value('epfVoluntary')) urgent(t('No EPF contributions yet. Employees can usually claim up to RM4,000.'));
  if (value('employment') && !cents('pcb') && taxCharged > 0) urgent(t('No monthly tax deduction (PCB) yet. Without it, the tax still to pay looks too high.'));
  if (joint && !spouseIncome) urgent(t('Joint assessment needs your spouse’s total income ({item}).', { item: item('B11') }));
  if (value('disabledSpouse') && !spouseRelief) info(t('Disabled spouse relief ({item}) counts only if your spouse has no income or you choose joint assessment.', { item: item('G15') }));
  if (f2Entered > f2) info(t('Donations under {item} count up to 10% of your income: {claimed} of {entered}.', { item: item('F2'), claimed: formatRM(f2), entered: formatRM(f2Entered) }));
  rules.reliefs.forEach(group => {
    const relief = reliefs[group.id];
    if (relief.entered > relief.claimed) info(t('{relief} ({item}): {claimed} of {entered} counts. The rest is above the limit.', { relief: group.title, item: group.code, claimed: formatRM(relief.claimed), entered: formatRM(relief.entered) }));
  });
  if (rules.caution) info(rules.caution);

  const lossLines: FormLine[] = business ? [
    ...(business.loss ? [
      { code: 'M1a', label: t('This year’s business losses'), amount: business.loss },
      { code: 'M1c', label: t('Used this year'), amount: lossUsed },
      { code: 'M1d', label: t('Left to carry forward'), amount: business.loss - lossUsed, computed: true },
    ] : []),
    ...(business.allowancesLeft ? [{ code: 'M2', label: t('Capital allowances to carry forward'), amount: business.allowancesLeft }] : []),
  ] : [];
  const codes = (lines: FormLine[]) => lines.map(line => ({ ...line, code: item(line.code) }));
  return {
    business: business?.summary ?? [], reliefs, amounts, aggregateIncome, totalRelief, chargeableIncome, taxCharged, paid, balance, topRate: band.rate, checks,
    sections: [
      ...(business ? [{ title: t('Part N: main business'), lines: business.account }, { title: t('Worksheet HK-1: from profit to taxable income'), lines: business.worksheet }] : []),
      { title: t('Part B: income'), lines: [
        ...(business?.lines ?? []),
        ...incomeLines,
        ...codes([
          { code: 'B6', label: t('Aggregate income'), amount: aggregateIncome, total: true, computed: true },
          ...(business ? [{ code: 'B15', label: t('This year’s business losses'), amount: lossUsed }] : []),
          { code: 'B9', label: t('Approved donations (from {item})', { item: item('F8') }), amount: donations, computed: true },
          { code: 'B10', label: t('Total income'), amount: ownIncome, total: true, computed: true },
          ...(joint ? [
            { code: 'B11', label: t('Total income transferred from spouse'), amount: spouseIncome },
            { code: 'B11a', label: t('Dividends reported by spouse'), amount: value('spouseDividends') },
            { code: 'B11b', label: t('Aggregate income reported by spouse'), amount: value('spouseAggregate') },
            { code: 'B12', label: t('Combined income'), amount: totalIncome, total: true, computed: true },
          ] : []),
          { code: 'B13', label: t('Total reliefs (from {item})', { item: item('G23') }), amount: totalRelief, computed: true },
          { code: 'B14', label: t('Chargeable income'), amount: chargeableIncome, total: true, computed: true },
        ]),
      ] },
      { title: t('Part {letter}: donations', { letter: item('F1')[0] }), lines: [
        ...donationLines,
        { code: item('F8'), label: t('Total approved donations'), amount: donations, total: true, computed: true },
      ] },
      { title: t('Part {letter}: reliefs', { letter: item('G1')[0] }), lines: [
        ...reliefLines,
        { code: item('G23'), label: t('Total reliefs'), amount: totalRelief, total: true, computed: true },
      ] },
      { title: t('Part B: tax'), lines: [
        ...codes([
          { code: 'B16', label: llpProfit ? t('2% on {amount} of dividends and LLP profit', { amount: formatRM(dividendPart + llpPart) }) : t('2% on {amount} of dividends', { amount: formatRM(dividendPart + llpPart) }), amount: flatTax, computed: true },
          { code: 'B17a', label: t('Tax on the first {amount}', { amount: formatRM(band.floor) }), amount: band.first, computed: true },
          { code: 'B17b', label: t('Tax on the balance of {amount} at {rate}%', { amount: formatRM(ordinaryPart - band.floor), rate: band.rate }), amount: band.rest, computed: true },
          { code: 'B19', label: t('Total income tax'), amount: totalTax, total: true, computed: true },
          { code: 'B21', label: t('Rebate: yourself'), amount: selfRebate, computed: true },
          { code: 'B21', label: t('Rebate: spouse'), amount: spouseRebate, computed: true },
          { code: 'B21', label: t('Rebate: departure levy for umrah or pilgrimage'), amount: cents('umrahLevy') },
          { code: 'B21', label: t('Rebate: zakat and fitrah'), amount: cents('zakat') },
          { code: 'B22', label: t('Total tax charged'), amount: taxCharged, total: true, computed: true },
        ]),
        ...['s110', 'foreignTax', 'pcb', 'cp500', 'agentTax'].map(id => {
          const field = rules.credits.find(credit => credit.id === id)!;
          return { code: field.code, label: field.label, amount: id === 'foreignTax' ? foreignTax : cents(id) };
        }),
        { code: item('B28'), label: balance >= 0 ? t('Balance of tax to pay') : t('Tax paid in excess (refund)'), amount: Math.abs(balance), total: true, computed: true },
      ] },
      ...(business ? [{ title: t('Part M: losses and allowances'), lines: lossLines }] : []),
    ].filter(section => section.lines.length > 0),
  };
};
