// The other forms people ask about, from LHDN's pages for employers,
// individuals and companies and its 2026 tax guide (checked on 27 December 2026).
import { LINKS } from './rules';
import { Text } from '../i18n';

export interface CpForm { code: string; what: Text; when: Text }

export const CP_FORMS: { title: Text; link: [Text, string]; forms: CpForm[] }[] = [
  { title: 'For yourself', link: ['LHDN’s forms for individuals', LINKS.forms], forms: [
    { code: 'EA', what: 'Your pay, EPF and PCB for the year. Your employer gives it to you. Scan it on My Profile.', when: 'By the end of February' },
    { code: 'TP1', what: 'Tells your employer your reliefs and zakat, so less PCB is taken from your pay.', when: 'At least twice a year' },
    { code: 'TP3', what: 'Tells a new employer what you earned and paid at earlier jobs this year.', when: 'When you change jobs' },
    { code: 'CP30', what: 'Shows a partner’s share of the partnership’s income. The partnership gives it to you.', when: 'With Form P, due 30 June' },
    { code: 'CP38', what: 'LHDN’s order to take extra tax from your pay for tax you still owe. PCB continues beside it.', when: 'Paid by the 15th of the next month' },
  ] },
  { title: 'If you employ people', link: ['LHDN on employers’ duties', LINKS.employer], forms: [
    { code: 'CP39', what: 'The monthly PCB payment for your staff, sent online: e-PCB, e-Data PCB or e-CP39.', when: 'By the 15th of the next month' },
    { code: 'EA', what: 'Yearly statement of pay for each employee.', when: 'By the end of February' },
    { code: 'E, CP8D', what: 'The employer’s yearly return with the list of employees.', when: 'By 31 March' },
    { code: 'CP58', what: 'Payments and gifts to agents, dealers and distributors.', when: 'By 31 March' },
    { code: 'CP22', what: 'Reports a new employee. Only online, in MyTax.', when: 'Within 30 days of the start' },
    { code: 'CP22A', what: 'Reports an employee who is leaving. CP22B for the public sector.', when: 'At least 30 days before the last day' },
    { code: 'CP21', what: 'Reports an employee who leaves Malaysia for more than 3 months.', when: 'At least 30 days before departure' },
  ] },
  { title: 'For a company or LLP', link: ['LHDN on tax estimates', LINKS.cp204], forms: [
    { code: 'CP204A', what: 'Changes the CP204 estimate.', when: 'In month 6, 9 or 11' },
    { code: 'CP204B', what: 'Reports a new financial year end.', when: '30 days before the new or old year end, whichever is earlier' },
    { code: 'CP205', what: 'LHDN’s own estimate when no CP204 was sent. A fine is possible too.', when: 'Sent by LHDN' },
    { code: 'CP207', what: 'The payment slip for company tax and instalments.', when: 'By the 15th for instalments' },
    { code: 'Form C', what: 'The company’s yearly tax return. This app does not prepare it.', when: '7 months after the year end' },
  ] },
];
