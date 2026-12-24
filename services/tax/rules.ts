// Malaysian personal income tax rules for resident individuals without a
// business (Form BE). To add a year, add an entry to TAX_YEARS.
//
// Sources, checked on 24 December 2026:
//   Reliefs YA 2025   https://www.hasil.gov.my/en/individu/pelepasan-cukai/
//   Rates             https://www.hasil.gov.my/en/individu/kadar-cukai/
//   Rebates           https://www.hasil.gov.my/en/individu/rebat/
//   Form BE notes     https://ef.hasil.gov.my/eBE2026/Pdf/Nota_BE.pdf
//   Changes YA 2026   https://belanjawan.mof.gov.my/pdf/belanjawan2026/ucapan/lampiran-cukai.pdf (appendices 1-7)
//   Changes YA 2027   https://belanjawan.mof.gov.my/pdf/belanjawan2027/ucapan/ub27.pdf (Lampiran II)

export const LINKS = {
  myTax: 'https://mytax.hasil.gov.my',
  pay: 'https://byrhasil.hasil.gov.my/',
  reliefs: 'https://www.hasil.gov.my/en/individu/pelepasan-cukai/',
  rates: 'https://www.hasil.gov.my/en/individu/kadar-cukai/',
  rebates: 'https://www.hasil.gov.my/en/individu/rebat/',
  declare: 'https://www.hasil.gov.my/en/individu/lapor-pendapatan/',
  whoPays: 'https://www.hasil.gov.my/en/individu/pengenalan-cukai-pendapatan-individu/',
  programme: 'https://www.hasil.gov.my/en/borang/program-memfail-borang-nyata/',
  forms: 'https://www.hasil.gov.my/en/muat-turun-borang/muat-turun-borang-individu/',
  notes: 'https://ef.hasil.gov.my/eBE2026/Pdf/Nota_BE.pdf',
  refund: 'https://www.hasil.gov.my/en/individu/bayaran/cukai-terlebih-bayar/',
  news: 'https://www.hasil.gov.my/en/pengumuman-kenyataan-media/',
  contact: 'https://www.hasil.gov.my/en/hubungi-kami/',
  budget2026: 'https://belanjawan.mof.gov.my/pdf/belanjawan2026/ucapan/lampiran-cukai.pdf',
  budget2027: 'https://belanjawan.mof.gov.my/pdf/belanjawan2027/ucapan/ub27.pdf',
};

export interface TaxField {
  id: string;
  code: string; // Item number on Form BE
  label: string;
  help?: string;
  kind: 'money' | 'count' | 'flag';
  limit?: number; // Most that counts for this item on its own
  receipts?: boolean; // Receipts can be filed under this item
}

export interface ReliefGroup {
  code: string;
  title: string;
  cap: number; // Most that counts for the whole group
  note?: string;
  fields: TaxField[];
}

export interface TaxYear {
  year: number;
  selfRelief: number;
  /** [upper bound of the band, rate in %], lowest band first */
  bands: [number, number][];
  income: TaxField[];
  reliefs: ReliefGroup[];
  dueDate: string;
  graceDate: string;
  /** Shown wherever the year's rules are not final yet */
  caution?: string;
}

const money = (id: string, code: string, label: string, extra: Partial<TaxField> = {}): TaxField => ({ id, code, label, kind: 'money', ...extra });
const claim = (id: string, code: string, label: string, extra: Partial<TaxField> = {}): TaxField => money(id, code, label, { receipts: true, ...extra });

export const DIVIDEND_FREE = 100_000; // Above this, dividends are taxed at 2%
export const DIVIDEND_RATE = 0.02;
export const REBATE = 400;
export const REBATE_MAX_INCOME = 35_000;
export const SPOUSE_RELIEF = 4_000;

// Years of assessment 2023 to 2026
const BANDS_2023: [number, number][] = [
  [5_000, 0], [20_000, 1], [35_000, 3], [50_000, 6], [70_000, 11], [100_000, 19],
  [400_000, 25], [600_000, 26], [2_000_000, 28], [Infinity, 30],
];

const INCOME_2025: TaxField[] = [
  money('employment', 'B1', 'Employment income', { help: 'Total taxable pay on your EA form: salary, bonus, allowances and benefits.' }),
  { id: 'employers', code: 'B1a', label: 'Number of employments', kind: 'count' },
  money('dividends', 'B2', 'Malaysian dividends received', { help: 'Enter the full amount. The first RM100,000 is left out for you; the rest is taxed at 2%.' }),
  money('rent', 'B3', 'Rental income', { help: 'After expenses you may deduct, such as assessment, quit rent and repairs.' }),
  money('otherIncome', 'B4', 'Interest, royalties, pension and other income', { help: 'Leave out tax-exempt income, such as interest from licensed Malaysian banks.' }),
  money('foreignIncome', 'B5', 'Taxable foreign income brought into Malaysia', { help: 'Usually 0: individuals are exempt until 31 December 2036, except partnership business income.' }),
];

/** Only for joint assessment in this person's name */
export const SPOUSE_INCOME: TaxField[] = [
  money('spouseTotal', 'B11', 'Spouse’s total income (B10 on their form)'),
  money('spouseDividends', 'B11a', 'Spouse’s dividends (B2 on their form)'),
  money('spouseAggregate', 'B11b', 'Spouse’s aggregate income (B6 on their form)'),
];

const DONATIONS_LIMITED = 'Limited to 10% of your aggregate income, together with the other F2 items.';
export const DONATIONS: TaxField[] = [
  claim('giftGovernment', 'F1', 'Money given to the government or a local authority'),
  claim('giftApproved', 'F2a', 'Money given to approved institutions or funds', { help: `Needs a receipt with an LHDN approval number. ${DONATIONS_LIMITED}` }),
  claim('giftSports', 'F2b', 'Money given to approved sports activities', { help: DONATIONS_LIMITED }),
  claim('giftNational', 'F2c', 'Gifts to approved projects of national interest', { help: DONATIONS_LIMITED }),
  claim('giftWakaf', 'F2d', 'Wakaf, or endowment to a public university', { help: DONATIONS_LIMITED }),
  claim('giftArtefacts', 'F3', 'Artefacts, manuscripts or paintings given to the government'),
  claim('giftLibrary', 'F4', 'Money given to libraries', { limit: 20_000 }),
  claim('giftDisabled', 'F5', 'Facilities in public places for disabled people'),
  claim('giftHealthcare', 'F6', 'Money or medical equipment for approved healthcare facilities', { limit: 20_000 }),
  claim('giftGallery', 'F7', 'Paintings given to the National or a state art gallery'),
];

const RELIEFS_2025: ReliefGroup[] = [
  { code: 'G2', title: 'Parents and grandparents', cap: 8_000, note: 'They must live in Malaysia, be treated here, and have a doctor’s confirmation.', fields: [
    claim('parentsMedical', 'G2(i)', 'Medical, dental, special needs or carer'),
    claim('parentsCheckup', 'G2(ii)', 'Full medical check-up and vaccination', { limit: 1_000 }),
  ] },
  { code: 'G3', title: 'Equipment for a disabled person', cap: 6_000, note: 'For you, your spouse, child or parent, registered with JKM. Not glasses or contact lenses.', fields: [
    claim('disabledEquipment', 'G3', 'Wheelchair, hearing aid and similar'),
  ] },
  { code: 'G4', title: 'You are disabled', cap: 7_000, fields: [
    { id: 'disabledSelf', code: 'G4', label: 'I am registered with JKM as disabled', kind: 'flag' },
  ] },
  { code: 'G5', title: 'Your education', cap: 7_000, fields: [
    claim('eduDegree', 'G5(i)', 'Below master’s level', { help: 'Law, accounting, Islamic finance, technical, vocational, industrial, scientific or technology only.' }),
    claim('eduPostgrad', 'G5(ii)', 'Master’s or doctorate, any subject'),
    claim('eduUpskill', 'G5(iii)', 'Recognised upskilling courses', { limit: 2_000 }),
  ] },
  { code: 'G6–G8', title: 'Medical', cap: 10_000, note: 'For you, your spouse or child.', fields: [
    claim('medSerious', 'G6(i)', 'Serious illness'),
    claim('medFertility', 'G6(ii)', 'Fertility treatment'),
    claim('medVaccine', 'G6(iii)', 'Vaccination', { limit: 1_000 }),
    claim('medDental', 'G6(iv)', 'Dental examination and treatment', { limit: 1_000 }),
    claim('medCheckup', 'G7', 'Check-ups, disease tests, mental health, home health monitors', { limit: 1_000 }),
    claim('medLearning', 'G8', 'Child’s learning disability: diagnosis and early intervention', { limit: 6_000 }),
  ] },
  { code: 'G9', title: 'Lifestyle', cap: 2_500, note: 'For you, your spouse or child. Internet bills must be in your own name.', fields: [
    claim('lifestyle', 'G9', 'Books, computer, phone, tablet, internet, hobby courses'),
  ] },
  { code: 'G10', title: 'Sports', cap: 1_000, note: 'For you, your spouse, child or parents.', fields: [
    claim('sports', 'G10', 'Sports equipment, facility hire, competitions, gym'),
  ] },
  { code: 'G11', title: 'Breastfeeding equipment', cap: 1_000, note: 'Claimed by the mother, for a child aged 2 or under. Once every 2 years.', fields: [
    claim('breastfeeding', 'G11', 'Breast pump, milk storage, cooler'),
  ] },
  { code: 'G12', title: 'Childcare and kindergarten', cap: 3_000, note: 'Registered centres, child aged 6 or under. One parent claims.', fields: [
    claim('childcare', 'G12', 'Fees paid'),
  ] },
  { code: 'G13', title: 'SSPN savings', cap: 8_000, fields: [
    claim('sspn', 'G13', 'Net deposits', { help: 'Deposits minus withdrawals in the same year.' }),
  ] },
  { code: 'G14', title: 'Spouse or alimony', cap: SPOUSE_RELIEF, note: 'Added for you when your spouse has no income or you choose joint assessment. Not allowed if your spouse has over RM4,000 of foreign income, unless disabled.', fields: [
    money('alimony', 'G14', 'Alimony to a former wife under a formal agreement'),
  ] },
  { code: 'G15', title: 'Disabled spouse', cap: 6_000, fields: [
    { id: 'disabledSpouse', code: 'G15', label: 'My spouse is registered with JKM as disabled', kind: 'flag' },
  ] },
  { code: 'G17', title: 'EPF and life insurance', cap: 7_000, note: 'EPF up to RM4,000, plus life insurance or extra voluntary EPF up to RM3,000.', fields: [
    money('epf', 'G17(ii)', 'EPF contributions, compulsory', { help: 'Your own share, on your EA form or EPF statement.' }),
    claim('epfVoluntary', 'G17(ii)', 'EPF contributions, voluntary'),
    claim('lifeInsurance', 'G17(i)', 'Life insurance or family takaful', { help: 'On your own or your spouse’s life.' }),
  ] },
  { code: 'G18', title: 'Private retirement scheme', cap: 3_000, fields: [
    claim('prs', 'G18', 'PRS and deferred annuity'),
  ] },
  { code: 'G19', title: 'Education and medical insurance', cap: 4_000, fields: [
    claim('medInsurance', 'G19', 'Premiums for you, your spouse or child'),
  ] },
  { code: 'G20', title: 'SOCSO', cap: 350, fields: [
    money('socso', 'G20', 'SOCSO and EIS contributions', { help: 'Your own share, on your EA form or payslips.' }),
  ] },
  { code: 'G21', title: 'EV charging and food composting', cap: 2_500, note: 'Not for business use. Composting machine once every 3 years.', fields: [
    claim('green', 'G21', 'EV charging equipment or subscription, composting machine'),
  ] },
  { code: 'G22', title: 'First home loan interest', cap: 7_000, note: 'Sale and purchase agreement signed 1 January 2025 to 31 December 2027. Claim for 3 years in a row.', fields: [
    claim('housingInterest', 'G22', 'Interest paid'),
    { id: 'housingAbove500k', code: 'G22(ii)', label: 'The home cost RM500,001 to RM750,000 (limit RM5,000)', kind: 'flag' },
  ] },
];

/** G16: relief per child, and how the claim is split between parents */
export const CHILDREN: { id: string; code: string; label: string; amount: number }[] = [
  { id: 'childUnder18', code: 'G16a', label: 'Under 18', amount: 2_000 },
  { id: 'childPreUni', code: 'G16b', label: '18 or over, full-time A-Level, matriculation or certificate', amount: 2_000 },
  { id: 'childStudying', code: 'G16b', label: '18 or over, in higher education', amount: 8_000 },
  { id: 'childDisabled', code: 'G16c', label: 'Disabled', amount: 8_000 },
  { id: 'childDisabledStudying', code: 'G16c', label: 'Disabled, 18 or over, in higher education', amount: 16_000 },
];
export const halfClaim = (id: string) => `${id}Half`;

export const CREDITS: TaxField[] = [
  money('pcb', 'B27', 'Monthly tax deduction (PCB / MTD)', { help: 'On your EA form. For joint assessment, add your spouse’s.' }),
  money('cp500', 'B27', 'Instalments you paid (CP500)'),
  money('agentTax', 'B27', '2% deducted from agent commission (section 107D)'),
  claim('zakat', 'B21', 'Zakat and fitrah paid'),
  claim('umrahLevy', 'B21', 'Departure levy for umrah or pilgrimage', { help: 'Two trips in a lifetime. Not for hajj.' }),
  money('s110', 'B23', 'Tax deducted at source (section 110)'),
  money('foreignTax', 'B24', 'Foreign tax credit (sections 132 and 133)'),
];

const patchGroup = (groups: ReliefGroup[], code: string, patch: (group: ReliefGroup) => ReliefGroup) =>
  groups.map(group => (group.code === code ? patch(group) : group));
const relabel = (id: string, change: Partial<TaxField>) => (group: ReliefGroup): ReliefGroup =>
  ({ ...group, fields: group.fields.map(field => (field.id === id ? { ...field, ...change } : field)) });

let reliefs2026 = RELIEFS_2025;
reliefs2026 = patchGroup(reliefs2026, 'G6–G8', relabel('medVaccine', { label: 'Vaccination (any vaccine approved by NPRA)' }));
reliefs2026 = patchGroup(reliefs2026, 'G6–G8', relabel('medLearning', { limit: 10_000 }));
reliefs2026 = patchGroup(reliefs2026, 'G12', group => ({
  ...group,
  title: 'Childcare, kindergarten and after-school care',
  note: 'Registered nursery or kindergarten to age 6; day care or transit centre registered with JKM to age 12. One parent claims.',
}));
reliefs2026 = patchGroup(reliefs2026, 'G17', relabel('lifeInsurance', { help: 'On your own, your spouse’s or your child’s life.' }));
reliefs2026 = patchGroup(reliefs2026, 'G21', group => ({
  ...relabel('green', { label: 'EV charging, composting machine, food waste grinder, home CCTV' })(group),
  title: 'EV charging, food waste and home CCTV',
  note: 'Not for business use. Composting machine once every 3 years; grinder and CCTV once every 2 years.',
}));
reliefs2026 = [...reliefs2026, { code: 'New', title: 'Malaysian attractions and culture', cap: 1_000, note: 'Entrance fees only, not hotels or tour packages.', fields: [
  claim('tourism', 'New', 'Museums, theme parks, national parks, zoos, arts and culture programmes'),
] }];

export const TAX_YEARS: Record<number, TaxYear> = {
  2025: {
    year: 2025, selfRelief: 9_000, bands: BANDS_2023, income: INCOME_2025, reliefs: RELIEFS_2025,
    dueDate: '2026-04-30', graceDate: '2026-05-15',
  },
  2026: {
    year: 2026, selfRelief: 9_000, bands: BANDS_2023, reliefs: reliefs2026,
    income: [
      ...INCOME_2025,
      money('llpProfit', 'New', 'Profit received from an LLP (PLT)', { help: 'Enter the full amount. Only the part above RM100,000 is taxed, at 2%.' }),
    ],
    dueDate: '2027-04-30', graceDate: '2027-05-15',
    caution: 'LHDN has not published its YA 2026 relief list, filing form or 2027 filing programme yet. These rules are the YA 2025 list plus the Budget 2026 changes, and item numbers follow Form BE 2025.',
  },
};

/** The return being prepared: this year's, or the latest one with rules */
export const currentTaxYear = () => {
  const latest = Math.max(...Object.keys(TAX_YEARS).map(Number));
  return Math.min(new Date().getFullYear(), latest);
};

export const allFields = (rules: TaxYear): TaxField[] => [
  ...rules.income, ...SPOUSE_INCOME, ...DONATIONS, ...rules.reliefs.flatMap(group => group.fields), ...CREDITS,
  ...CHILDREN.flatMap(child => [
    { id: child.id, code: child.code, label: `Children, full claim: ${child.label}`, kind: 'count' as const },
    { id: halfClaim(child.id), code: child.code, label: `Children, 50% claim: ${child.label}`, kind: 'count' as const },
  ]),
];

/** Plain facts for the LHDN page and the assistant */
export const CHANGES_2026 = [
  'New relief up to RM1,000 for entrance fees to attractions and arts or culture programmes.',
  'Childcare relief of RM3,000 also covers registered after-school care, for children up to 12.',
  'Vaccination relief covers every vaccine approved by NPRA.',
  'Learning disability support for a child counts up to RM10,000 instead of RM6,000.',
  'Life insurance or takaful on your child’s life counts too.',
  'The RM2,500 EV and food waste relief also covers food waste grinders and home CCTV.',
  'Profit from an LLP (PLT) above RM100,000 is taxed at 2%.',
];
export const UPCOMING_CHANGES = [
  'Personal relief goes up from RM9,000 to RM12,000.',
  'RM70,001–100,000 is taxed at 18% instead of 19%, and RM100,001–150,000 at 24% instead of 25%.',
  'The 30% top rate starts above RM1 million instead of RM2 million.',
  'Lifestyle relief also covers AI software subscriptions, pet adoption from registered shelters, and vet vaccination and neutering.',
  'Medical relief also covers postnatal care up to RM3,000 and takes in breastfeeding equipment.',
  'Care for parents and grandparents no longer needs a doctor’s confirmation.',
  'Education relief covers any subject from certificate level, TVET courses up to RM3,000, and RM2,000 for hobby courses or children’s STEM, arts, language and religious classes.',
  'Sports relief also covers sports shoes up to RM300, and the RM1,000 attractions relief continues for one more year.',
  'SOCSO relief also covers gig workers, with RM150 more for voluntary schemes.',
];
