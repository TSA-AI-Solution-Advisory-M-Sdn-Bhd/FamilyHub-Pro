import { Bill, TaxReturn, UserProfile } from '../../types';
import {
  CHILDREN, CREDITS, DIVIDEND_FREE, DIVIDEND_RATE, DONATIONS, REBATE, REBATE_MAX_INCOME, SPOUSE_RELIEF,
  TaxYear, halfClaim,
} from './rules';

export const EMPTY_RETURN: TaxReturn = { assessment: 5, values: {}, receipts: [], excludedBillIds: [] };

/** A figure the app worked out by itself, from data entered on other pages */
export interface AutoAmount {
  field: string;
  amount: number;
  source: string;
  billId?: string;
  date?: string;
}

/** One line of Form BE */
export interface FormLine {
  code: string;
  label: string;
  amount: number;
  total?: boolean;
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
  /** Rate on the next ringgit earned, in % */
  topRate: number;
  checks: { urgent: boolean; text: string }[];
}

export const formatRM = (amount: number, cents = false) =>
  `RM${Math.abs(amount).toLocaleString('en-MY', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 })}`;

/** Paid internet bills and the income on My Profile fill the form by themselves. */
export const autoAmounts = (year: number, taxReturn: TaxReturn, bills: Bill[], profile: UserProfile, currency: string): AutoAmount[] => {
  const fromBills = bills
    .filter(bill => bill.type === 'internet' && bill.isPaid && bill.currency === 'MYR'
      && bill.dueDate.startsWith(String(year)) && !taxReturn.excludedBillIds.includes(bill.id))
    .map(bill => ({ field: 'lifestyle', amount: Number(bill.amount) || 0, source: bill.title || `Internet bill ${bill.dueDate}`, billId: bill.id, date: bill.dueDate }));

  // Only an estimate, so the first figure the user enters replaces it
  const estimate = taxReturn.values.employment === undefined && currency === 'MYR' && profile.monthlyIncome > 0
    ? [{ field: 'employment', amount: profile.monthlyIncome * 12, source: `My Profile: ${formatRM(profile.monthlyIncome)} × 12` }]
    : [];

  return [...estimate, ...fromBills];
};

/** Progressive tax, with the two parts Form BE asks for (B17a and B17b) */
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

export const computeTax = (rules: TaxYear, taxReturn: TaxReturn, auto: AutoAmount[]): TaxResult => {
  const { assessment } = taxReturn;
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

  // --- Income (B1 to B6) ---
  const aboveFree = (id: string) => Math.max(0, value(id) - DIVIDEND_FREE);
  const dividends = aboveFree('dividends');
  const llpProfit = rules.income.some(field => field.id === 'llpProfit') ? aboveFree('llpProfit') : 0;
  const incomeLines: FormLine[] = rules.income
    .filter(field => field.kind === 'money')
    .map(field => ({
      code: field.code,
      label: field.id === 'dividends' ? 'Malaysian dividends above RM100,000' : field.id === 'llpProfit' ? 'LLP profit above RM100,000' : field.label,
      amount: field.id === 'dividends' ? dividends : field.id === 'llpProfit' ? llpProfit : value(field.id),
    }));
  const aggregateIncome = incomeLines.reduce((sum, line) => sum + line.amount, 0);

  // --- Donations (F1 to F8) ---
  const tenPercent = ['giftApproved', 'giftSports', 'giftNational', 'giftWakaf'];
  const f2Entered = tenPercent.reduce((sum, id) => sum + value(id), 0);
  const f2 = Math.min(f2Entered, Math.floor(aggregateIncome * 0.1));
  const donationLines: FormLine[] = DONATIONS.map(field => ({
    code: field.code, label: field.label, amount: Math.min(value(field.id), field.limit ?? Infinity),
  }));
  const donations = f2 + DONATIONS.filter(field => !tenPercent.includes(field.id))
    .reduce((sum, field) => sum + Math.min(value(field.id), field.limit ?? Infinity), 0);

  const ownIncome = Math.max(0, aggregateIncome - donations);
  const spouseIncome = joint ? value('spouseTotal') : 0;
  const totalIncome = ownIncome + spouseIncome;

  // --- Reliefs (G1 to G23) ---
  const reliefs: Record<string, Relief> = {};
  const reliefLines: FormLine[] = [{ code: 'G1', label: 'Yourself and dependent relatives', amount: rules.selfRelief, computed: true }];

  for (const group of rules.reliefs) {
    let cap = group.cap;
    let entered = group.fields.reduce((sum, field) => sum + (field.kind === 'money' ? value(field.id) : 0), 0);
    let claimed: number;

    if (group.code === 'G4') {
      claimed = entered = value('disabledSelf') ? cap : 0;
    } else if (group.code === 'G14') {
      if (spouseRelief) entered = cap;
      claimed = Math.min(entered, cap);
    } else if (group.code === 'G15') {
      claimed = entered = value('disabledSpouse') && spouseRelief ? cap : 0;
    } else if (group.code === 'G17') {
      // Voluntary EPF first fills the RM4,000 for EPF; what is left over shares
      // the RM3,000 with life insurance (Form BE notes, G17, examples 1 to 4)
      const epf = Math.min(4_000, value('epf') + value('epfVoluntary'));
      const spareVoluntary = value('epfVoluntary') - Math.max(0, epf - value('epf'));
      const insurance = Math.min(3_000, value('lifeInsurance') + spareVoluntary);
      claimed = epf + insurance;
      reliefLines.push(
        { code: 'G17(i)', label: 'Life insurance or voluntary EPF', amount: insurance },
        { code: 'G17(ii)', label: 'EPF or approved scheme', amount: epf },
      );
    } else {
      if (group.code === 'G22' && value('housingAbove500k')) cap = 5_000;
      claimed = Math.min(cap, group.fields.reduce((sum, field) =>
        sum + (field.kind === 'money' ? Math.min(value(field.id), field.limit ?? Infinity) : 0), 0));
    }

    reliefs[group.code] = { entered, claimed, cap };

    // Groups with several items on the form list each one before the total
    const items = group.fields.filter(field => field.kind === 'money');
    if (items.length > 1 && group.code !== 'G17') {
      items.forEach(field => reliefLines.push({ code: field.code, label: field.label, amount: Math.min(value(field.id), field.limit ?? Infinity) }));
    }
    reliefLines.push({ code: group.code, label: `${group.title} (limit ${formatRM(cap)})`, amount: claimed, computed: items.length > 1 });

    if (group.code === 'G15') {
      let children = 0;
      CHILDREN.forEach(child => {
        const amount = child.amount * (value(child.id) + value(halfClaim(child.id)) / 2);
        children += amount;
        reliefLines.push({ code: child.code, label: `Children: ${child.label}`, amount });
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
  const estimate = auto.find(item => item.field === 'employment');
  if (estimate) urgent(`Employment income is only an estimate from ${estimate.source}. Replace it with the total on your EA form.`);
  else if (!aggregateIncome) urgent('Enter your income. Employees find it on the EA form from their employer.');
  if (value('employment') && !value('epf') && !value('epfVoluntary')) urgent('No EPF contributions yet. Employees can usually claim up to RM4,000.');
  if (value('employment') && !cents('pcb') && taxCharged > 0) urgent('No monthly tax deduction (PCB) yet. Without it, the tax still to pay looks too high.');
  if (joint && !spouseIncome) urgent('Joint assessment needs your spouse’s total income (B11).');
  if (value('disabledSpouse') && !spouseRelief) info('Disabled spouse relief (G15) counts only if your spouse has no income or you choose joint assessment.');
  if (f2Entered > f2) info(`Donations under F2 count up to 10% of your income: ${formatRM(f2)} of ${formatRM(f2Entered)}.`);
  rules.reliefs.forEach(group => {
    const relief = reliefs[group.code];
    if (relief.entered > relief.claimed) info(`${group.title} (${group.code}): ${formatRM(relief.claimed)} of ${formatRM(relief.entered)} counts. The rest is above the limit.`);
  });
  if (rules.caution) info(rules.caution);

  return {
    reliefs, amounts, aggregateIncome, totalRelief, chargeableIncome, taxCharged, paid, balance, topRate: band.rate, checks,
    sections: [
      { title: 'Part B: income', lines: [
        ...incomeLines,
        { code: 'B6', label: 'Aggregate income', amount: aggregateIncome, total: true, computed: true },
        { code: 'B9', label: 'Approved donations (from F8)', amount: donations, computed: true },
        { code: 'B10', label: 'Total income', amount: ownIncome, total: true, computed: true },
        ...(joint ? [
          { code: 'B11', label: 'Total income transferred from spouse', amount: spouseIncome },
          { code: 'B11a', label: 'Dividends reported by spouse', amount: value('spouseDividends') },
          { code: 'B11b', label: 'Aggregate income reported by spouse', amount: value('spouseAggregate') },
          { code: 'B12', label: 'Combined income', amount: totalIncome, total: true, computed: true },
        ] : []),
        { code: 'B13', label: 'Total reliefs (from G23)', amount: totalRelief, computed: true },
        { code: 'B14', label: 'Chargeable income', amount: chargeableIncome, total: true, computed: true },
      ] },
      { title: 'Part F: donations', lines: [
        ...donationLines,
        { code: 'F8', label: 'Total approved donations', amount: donations, total: true, computed: true },
      ] },
      { title: 'Part G: reliefs', lines: [
        ...reliefLines,
        { code: 'G23', label: 'Total reliefs', amount: totalRelief, total: true, computed: true },
      ] },
      { title: 'Part B: tax', lines: [
        { code: 'B16', label: `2% on ${formatRM(dividendPart + llpPart)} of dividends${llpProfit ? ' and LLP profit' : ''}`, amount: flatTax, computed: true },
        { code: 'B17a', label: `Tax on the first ${formatRM(band.floor)}`, amount: band.first, computed: true },
        { code: 'B17b', label: `Tax on the balance of ${formatRM(ordinaryPart - band.floor)} at ${band.rate}%`, amount: band.rest, computed: true },
        { code: 'B19', label: 'Total income tax', amount: totalTax, total: true, computed: true },
        { code: 'B21', label: 'Rebate: yourself', amount: selfRebate, computed: true },
        { code: 'B21', label: 'Rebate: spouse', amount: spouseRebate, computed: true },
        { code: 'B21', label: 'Rebate: departure levy for umrah or pilgrimage', amount: cents('umrahLevy') },
        { code: 'B21', label: 'Rebate: zakat and fitrah', amount: cents('zakat') },
        { code: 'B22', label: 'Total tax charged', amount: taxCharged, total: true, computed: true },
        ...CREDITS.filter(field => field.code !== 'B21').sort((a, b) => a.code.localeCompare(b.code))
          .map(field => ({ code: field.code, label: field.label, amount: field.id === 'foreignTax' ? foreignTax : cents(field.id) })),
        { code: 'B28', label: balance >= 0 ? 'Balance of tax to pay' : 'Tax paid in excess (refund)', amount: Math.abs(balance), total: true, computed: true },
      ] },
    ],
  };
};
