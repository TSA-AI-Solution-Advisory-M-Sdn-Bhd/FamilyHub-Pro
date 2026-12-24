import { TaxData, TaxReturn } from '../../types';
import { AutoAmount, TaxResult, formatRM } from './compute';
import { LINKS, TaxYear, allFields } from './rules';
import { PdfSheet } from '../pdf';

export const ASSESSMENTS: Record<TaxReturn['assessment'], string> = {
  5: 'Single, divorced or widowed',
  3: 'Married, separate assessment',
  4: 'Married, spouse has no income',
  1: 'Married, joint assessment in the husband’s name',
  2: 'Married, joint assessment in the wife’s name',
};

export interface Worksheet {
  data: TaxData;
  rules: TaxYear;
  taxReturn: TaxReturn;
  result: TaxResult;
  auto: AutoAmount[];
}

const NOTICE = 'Working paper made with FamilyHub, not an LHDN form. LHDN only accepts returns filed online, so enter these figures in e-BE on MyTax.';
const amountText = (amount: number) => amount.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Everything behind the claims, for the 7 years LHDN can ask for proof */
const claimedItems = ({ taxReturn, auto, rules }: Worksheet) => {
  const codes = new Map(allFields(rules).map(field => [field.id, field.code]));
  return [
    ...taxReturn.receipts.map(receipt => ({ date: receipt.date, code: codes.get(receipt.field) ?? '', text: receipt.description, amount: receipt.amount })),
    ...auto.filter(item => item.billId).map(item => ({ date: item.date ?? '', code: codes.get(item.field) ?? '', text: `${item.source} (from Bills)`, amount: item.amount })),
  ].sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }) || a.date.localeCompare(b.date));
};

export const taxPdf = (sheet: Worksheet): Uint8Array => {
  const { data, rules, taxReturn, result } = sheet;
  const title = `Income tax worksheet, year of assessment ${rules.year}`;
  const pdf = new PdfSheet(title);
  const { LEFT: left, RIGHT: right } = PdfSheet;

  pdf.paragraph(NOTICE);
  pdf.y += 8;
  const details: [string, string][] = [
    ['Name', data.name || '–'], ['Tax number (TIN)', data.tin || '–'],
    ['Assessment', `${taxReturn.assessment}, ${ASSESSMENTS[taxReturn.assessment]}`],
    ['Prepared on', new Date().toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' })],
  ];
  details.forEach(([label, text]) => {
    pdf.text(left, pdf.y, label, { gray: 0.45 });
    pdf.text(left + 110, pdf.y, text, { bold: true });
    pdf.y += 14;
  });

  pdf.y += 4;
  pdf.box(left, pdf.y, right - left, 46, 0.94);
  const figures: [string, string][] = [
    ['Chargeable income', formatRM(result.chargeableIncome)], ['Tax charged', formatRM(result.taxCharged, true)],
    ['Already paid', formatRM(result.paid, true)], [result.balance < 0 ? 'Refund' : 'Still to pay', formatRM(result.balance, true)],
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
      { text: amountText(line.amount), align: 'right', bold: line.total, gray: line.amount ? 0.1 : 0.6 },
    ], line.total));
  });

  if (result.checks.length) {
    pdf.heading('Check before you file');
    pdf.y += 6;
    result.checks.forEach(check => pdf.paragraph(`– ${check.text}`));
  }

  const items = claimedItems(sheet);
  if (items.length) {
    pdf.heading('Receipts behind these claims (keep them for 7 years)');
    items.forEach(item => pdf.row([
      { text: item.code, bold: true, gray: 0.3, size: 8.5 }, { text: item.date, x: 56, gray: 0.4 },
      { text: item.text, x: 116, width: 300 }, { text: amountText(item.amount), align: 'right' },
    ]));
  }

  pdf.heading('How to file');
  pdf.y += 6;
  FILING_STEPS.forEach((step, i) => pdf.paragraph(`${i + 1}. ${step}`));
  pdf.footer(`FamilyHub worksheet, YA ${rules.year}. Not an LHDN form.`);
  return pdf.toBytes(title);
};

export const FILING_STEPS = [
  `Sign in to MyTax at ${LINKS.myTax} with your identification number and password.`,
  'Under ezHASiL Services, open e-Filing and choose e-BE for this year of assessment.',
  'Check the details LHDN filled in from your employer, then enter the figures from this worksheet at the same item numbers.',
  'Compare LHDN’s total with the balance here. If they differ, LHDN’s calculation counts.',
  'Sign and send the form in MyTax, then save the acknowledgement slip.',
  `Pay any balance at ${LINKS.pay} with the bill number on the slip. LHDN pays refunds into the bank account you give in the form.`,
];

// A cell that starts like a formula would run in Excel
const cell = (value: string | number) => {
  const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const taxCsv = (sheet: Worksheet): string => {
  const { data, rules, taxReturn, result } = sheet;
  const rows: (string | number)[][] = [
    [`Income tax worksheet, year of assessment ${rules.year}`], [NOTICE],
    ['Name', data.name], ['Tax number (TIN)', data.tin], ['Assessment', ASSESSMENTS[taxReturn.assessment]], [],
    ['Item', 'Description', 'Amount (RM)'],
    ...result.sections.flatMap(section => [[section.title], ...section.lines.map(line => [line.code, line.label, line.amount.toFixed(2)])]),
    [], ['Receipts'], ['Item', 'Description', 'Amount (RM)', 'Date'],
    ...claimedItems(sheet).map(item => [item.code, item.text, item.amount.toFixed(2), item.date]),
  ];
  return `\uFEFF${rows.map(row => row.map(cell).join(',')).join('\r\n')}`; // Excel needs the mark to read UTF-8
};
