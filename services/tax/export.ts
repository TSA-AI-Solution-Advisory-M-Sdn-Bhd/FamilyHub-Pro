import { TaxData, TaxFormType, TaxReturn } from '../../types';
import { AutoAmount, TaxResult, formatRM } from './compute';
import { LINKS, TaxYear, allFields } from './rules';
import { PdfSheet } from '../pdf';
import { Text, formatDate, t } from '../i18n';

export const ASSESSMENTS: Record<TaxReturn['assessment'], Text> = {
  5: 'Single, divorced or widowed',
  3: 'Married, separate assessment',
  4: 'Married, spouse has no income',
  1: 'Married, joint assessment in the husband’s name',
  2: 'Married, joint assessment in the wife’s name',
};

export const FORMS: Record<TaxFormType, Text> = { BE: 'Form BE: no business', B: 'Form B: I have a business' };

export interface Worksheet {
  data: TaxData;
  rules: TaxYear;
  taxReturn: TaxReturn;
  result: TaxResult;
  auto: AutoAmount[];
}

const notice = (form: TaxFormType) => t('Working paper made with FamilyHub, not an LHDN form. LHDN only accepts returns filed online, so enter these figures in e-{form} on MyTax.', { form });
const amountText = (amount: number) => amount.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Everything behind the claims, for the 7 years LHDN can ask for proof */
const claimedItems = ({ taxReturn, auto, rules }: Worksheet) => {
  const codes = new Map(allFields(rules).map(field => [field.id, field.code]));
  return [
    ...taxReturn.receipts.map(receipt => ({ date: receipt.date, code: codes.get(receipt.field) ?? '', text: receipt.description, amount: receipt.amount })),
    ...auto.filter(item => item.origin === 'bill').map(item => ({ date: item.date ?? '', code: codes.get(item.field) ?? '', text: t('{name} (from Bills)', { name: item.source }), amount: item.amount })),
  ].sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }) || a.date.localeCompare(b.date));
};

/** Where the figures the app filled in by itself come from */
const filledItems = ({ auto, rules }: Worksheet) => {
  const fields = new Map(allFields(rules).map(field => [field.id, field]));
  return auto.filter(item => item.origin !== 'bill' && item.field !== 'employers' && fields.has(item.field))
    .map(item => ({ code: fields.get(item.field)!.code, text: `${fields.get(item.field)!.label}: ${item.source}`, amount: item.amount }))
    .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
};

const businessRows = ({ taxReturn, rules }: Worksheet): [string, string][] => {
  const details = taxReturn.business;
  if (rules.form !== 'B' || !details) return [];
  return ([
    [t('Business name (N1)'), details.name], [t('Registration no. (N1a)'), details.regNo],
    [t('Business code (N2)'), details.code], [t('Activity (N2a)'), details.activity],
  ] as [string, string][]).filter(([, text]) => text.trim());
};

const worksheetTitle = ({ form, year }: TaxYear) => t('Form {form} worksheet, year of assessment {year}', { form, year });

export const taxPdf = (sheet: Worksheet): Uint8Array => {
  const { data, rules, taxReturn, result } = sheet;
  const title = worksheetTitle(rules);
  const pdf = new PdfSheet(title);
  const { LEFT: left, RIGHT: right } = PdfSheet;

  pdf.paragraph(notice(rules.form));
  pdf.y += 8;
  const details: [string, string][] = [
    [t('Name'), data.name || '–'], [t('Tax number (TIN)'), data.tin || '–'],
    [t('Assessment'), `${taxReturn.assessment}, ${t(ASSESSMENTS[taxReturn.assessment])}`],
    ...businessRows(sheet),
    [t('Prepared on'), formatDate(new Date())],
  ];
  details.forEach(([label, text]) => {
    pdf.text(left, pdf.y, label, { gray: 0.45 });
    pdf.text(left + 130, pdf.y, text, { bold: true });
    pdf.y += 14;
  });

  pdf.y += 4;
  pdf.box(left, pdf.y, right - left, 46, 0.94);
  const figures: [string, string][] = [
    [t('Chargeable income'), formatRM(result.chargeableIncome)], [t('Tax charged'), formatRM(result.taxCharged, true)],
    [t('Already paid'), formatRM(result.paid, true)], [result.balance < 0 ? t('Refund') : t('Still to pay'), formatRM(result.balance, true)],
  ];
  figures.forEach(([label, text], i) => {
    pdf.text(left + 12 + i * 122, pdf.y + 17, label, { size: 8, gray: 0.4 });
    pdf.text(left + 12 + i * 122, pdf.y + 34, text, { size: 13, bold: true });
  });
  pdf.y += 46;

  result.sections.forEach(section => {
    pdf.heading(section.title);
    section.lines.forEach(line => pdf.row([
      { text: line.code, bold: true, gray: 0.3, size: 8.5 },
      { text: line.label, x: 56, width: 360, bold: line.total },
      { text: line.count ? String(line.amount) : amountText(line.amount), align: 'right', bold: line.total, gray: line.amount ? 0.1 : 0.6 },
    ], line.total));
  });

  if (result.checks.length) {
    pdf.heading(t('Check before you file'));
    pdf.y += 6;
    result.checks.forEach(check => pdf.paragraph(`– ${check.text}`));
  }

  const filled = filledItems(sheet);
  if (filled.length) {
    pdf.heading(t('Filled in from your records'));
    filled.forEach(item => pdf.row([
      { text: item.code, bold: true, gray: 0.3, size: 8.5 }, { text: item.text, x: 56, width: 360 }, { text: amountText(item.amount), align: 'right' },
    ]));
  }

  const items = claimedItems(sheet);
  if (items.length) {
    pdf.heading(t('Receipts behind these claims (keep them for 7 years)'));
    items.forEach(item => pdf.row([
      { text: item.code, bold: true, gray: 0.3, size: 8.5 }, { text: item.date, x: 56, gray: 0.4 },
      { text: item.text, x: 116, width: 300 }, { text: amountText(item.amount), align: 'right' },
    ]));
  }

  pdf.heading(t('How to file'));
  pdf.y += 6;
  filingSteps(rules.form).forEach((step, i) => pdf.paragraph(`${i + 1}. ${step}`));
  pdf.footer(t('FamilyHub worksheet for Form {form}, YA {year}. Not an LHDN form.', { form: rules.form, year: rules.year }));
  return pdf.toBytes(title);
};

export const filingSteps = (form: TaxFormType) => [
  t('Sign in to MyTax at {address} with your identification number and password.', { address: LINKS.myTax }),
  t('Under ezHASiL Services, open e-Filing and choose e-{form} for this year of assessment.', { form }),
  t('Check the details LHDN filled in from your employer, then enter the figures from this worksheet at the same item numbers.'),
  t('Compare LHDN’s total with the balance here. If they differ, LHDN’s calculation counts.'),
  t('Sign and send the form in MyTax, then save the acknowledgement slip.'),
  t('Pay any balance at {address} with the bill number on the slip. LHDN pays refunds into the bank account you give in the form.', { address: LINKS.pay }),
];

// A cell that starts like a formula would run in Excel
const cell = (value: string | number) => {
  const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) && !/^-\d+(\.\d+)?$/.test(value) ? `'${value}` : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const toCsv = (rows: (string | number)[][]) => `\uFEFF${rows.map(row => row.map(cell).join(',')).join('\r\n')}`; // Excel needs the mark to read UTF-8

export const taxCsv = (sheet: Worksheet): string => {
  const { data, rules, taxReturn, result } = sheet;
  const columns = [t('Item'), t('Description'), t('Amount (RM)')];
  const rows: (string | number)[][] = [
    [worksheetTitle(rules)], [notice(rules.form)],
    [t('Name'), data.name], [t('Tax number (TIN)'), data.tin], [t('Assessment'), t(ASSESSMENTS[taxReturn.assessment])], ...businessRows(sheet), [],
    columns,
    ...result.sections.flatMap(section => [[section.title], ...section.lines.map(line => [line.code, line.label, line.count ? line.amount : line.amount.toFixed(2)])]),
    [], [t('Filled in from your records')], columns,
    ...filledItems(sheet).map(item => [item.code, item.text, item.amount.toFixed(2)]),
    [], [t('Receipts')], [...columns, t('Date')],
    ...claimedItems(sheet).map(item => [item.code, item.text, item.amount.toFixed(2), item.date]),
  ];
  return toCsv(rows);
};
