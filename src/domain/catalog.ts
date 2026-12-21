// Static reference data. Ported from the web demo.
// Doses and times are starting suggestions the patient confirms from their discharge letter.

export type MedClass = 'dapt' | 'bb' | 'acei' | 'statin' | 'other';

export type Hmo = { id: string; name: string; phone: string; url: string };

// TODO(M3): verify every call-centre number before launch.
export const HMOS: Hmo[] = [
  { id: 'clalit', name: 'Clalit', phone: '*2700', url: 'https://www.clalit.co.il' },
  { id: 'maccabi', name: 'Maccabi', phone: '*3555', url: 'https://www.maccabi4u.co.il' },
  { id: 'meuhedet', name: 'Meuhedet', phone: '*3833', url: 'https://www.meuhedet.co.il' },
  { id: 'leumit', name: 'Leumit', phone: '*507', url: 'https://www.leumit.co.il' },
];

export const EMERGENCY_PHONE = '101'; // Magen David Adom

// Placeholders, not real listings. TODO(M3): real pharmacy data or HMO pharmacy-finder links.
export const PHARMACIES = [
  { name: 'Super-Pharm, city centre', dist: '0.6 km', hours: 'Open until 23:00', phone: '03-555-0141' },
  { name: 'Be Pharm, mall branch', dist: '1.4 km', hours: 'Open until 22:00', phone: '03-555-0188' },
  { name: 'HMO pharmacy, health centre', dist: '2.1 km', hours: 'Closes 19:00', phone: '03-555-0102' },
  { name: 'On-call night pharmacy', dist: '4.8 km', hours: 'Open 24 hours', phone: '03-555-0199' },
];

export const CLASS_LABEL: Record<MedClass, string> = {
  dapt: 'Antiplatelet (DAPT)',
  bb: 'Beta blocker',
  acei: 'ACE inhibitor / ARB',
  statin: 'Statin',
  other: 'Other',
};

export const CLASS_COLOR: Record<MedClass, string> = {
  dapt: '#d7261e',
  bb: '#2f6fdb',
  acei: '#c27a00',
  statin: '#7b4bd1',
  other: '#6f5d63',
};

export type CatalogItem = { id: string; name: string; doses: string[]; times: string[]; p2y12?: boolean };
export type CatalogGroup = { g: MedClass; title: string; note: string; items: CatalogItem[] };

export const CATALOG: CatalogGroup[] = [
  {
    g: 'dapt',
    title: 'Antiplatelets (DAPT)',
    note: 'Usually aspirin plus one of the others. These are critical.',
    items: [
      { id: 'asa', name: 'Aspirin', doses: ['75 mg', '100 mg'], times: ['08:00'] },
      { id: 'clo', name: 'Clopidogrel (Plavix)', doses: ['75 mg'], times: ['08:00'], p2y12: true },
      { id: 'pra', name: 'Prasugrel (Effient)', doses: ['5 mg', '10 mg'], times: ['08:00'], p2y12: true },
      { id: 'tic', name: 'Ticagrelor (Brilinta)', doses: ['60 mg', '90 mg'], times: ['08:00', '20:00'], p2y12: true },
    ],
  },
  {
    g: 'bb',
    title: 'Beta blockers',
    note: 'Slow and protect the heart.',
    items: [
      { id: 'bis', name: 'Bisoprolol', doses: ['1.25 mg', '2.5 mg', '5 mg', '10 mg'], times: ['08:00'] },
      { id: 'met', name: 'Metoprolol', doses: ['25 mg', '50 mg', '100 mg'], times: ['08:00'] },
      { id: 'car', name: 'Carvedilol', doses: ['3.125 mg', '6.25 mg', '12.5 mg', '25 mg'], times: ['08:00', '20:00'] },
    ],
  },
  {
    g: 'acei',
    title: 'ACE inhibitors / ARBs',
    note: 'Protect the heart and lower blood pressure.',
    items: [
      { id: 'ram', name: 'Ramipril', doses: ['1.25 mg', '2.5 mg', '5 mg', '10 mg'], times: ['08:00'] },
      { id: 'ena', name: 'Enalapril', doses: ['5 mg', '10 mg', '20 mg'], times: ['08:00', '20:00'] },
      { id: 'los', name: 'Losartan', doses: ['25 mg', '50 mg', '100 mg'], times: ['08:00'] },
      { id: 'val', name: 'Valsartan', doses: ['40 mg', '80 mg', '160 mg'], times: ['08:00', '20:00'] },
      { id: 'can', name: 'Candesartan', doses: ['4 mg', '8 mg', '16 mg'], times: ['08:00'] },
    ],
  },
  {
    g: 'statin',
    title: 'Statins',
    note: 'Lower cholesterol and stabilise plaque.',
    items: [
      { id: 'ato', name: 'Atorvastatin', doses: ['20 mg', '40 mg', '80 mg'], times: ['20:00'] },
      { id: 'ros', name: 'Rosuvastatin', doses: ['10 mg', '20 mg', '40 mg'], times: ['20:00'] },
    ],
  },
];

export const CATALOG_BY_ID: Record<string, CatalogItem & { cls: MedClass }> = Object.fromEntries(
  CATALOG.flatMap((c) => c.items.map((i) => [i.id, { ...i, cls: c.g }])),
);

export const TIME_SLOTS: [string, string][] = [
  ['08:00', 'Morning'],
  ['14:00', 'Noon'],
  ['20:00', 'Evening'],
  ['22:00', 'Bedtime'],
];
