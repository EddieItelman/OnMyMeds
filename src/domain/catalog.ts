// Static reference data.
// Doses and times are starting suggestions the patient confirms from their discharge letter or prescription.
// Brand names are common Israeli ones, to help patients recognise the box. TODO(M3): Edi to review the list,
// brands and default times.

export type MedClass =
  | 'dapt'
  | 'anticoag'
  | 'bb'
  | 'acei'
  | 'statin'
  | 'hf'
  | 'diur'
  | 'bp'
  | 'lipid'
  | 'rhythm'
  | 'angina'
  | 'ppi'
  | 'diab'
  | 'other';

export type Hmo = { id: 'clalit' | 'maccabi' | 'meuhedet' | 'leumit'; name: string; phone: string; url: string };

// TODO(M3): verify every call-centre number before launch.
export const HMOS: Hmo[] = [
  { id: 'clalit', name: 'Clalit', phone: '*2700', url: 'https://www.clalit.co.il' },
  { id: 'maccabi', name: 'Maccabi', phone: '*3555', url: 'https://www.maccabi4u.co.il' },
  { id: 'meuhedet', name: 'Meuhedet', phone: '*3833', url: 'https://www.meuhedet.co.il' },
  { id: 'leumit', name: 'Leumit', phone: '*507', url: 'https://www.leumit.co.il' },
];

export const EMERGENCY_PHONE = '101'; // Magen David Adom

// Placeholders, not real listings. TODO(M3): real pharmacy data or HMO pharmacy-finder links.
// Names and hours are translated in i18n (ph0..ph3, openUntil / closes / open24).
export type Pharmacy = { key: 'ph0' | 'ph1' | 'ph2' | 'ph3'; km: number; hours: { kind: 'until' | 'closes' | '24h'; t?: string }; phone: string };
export const PHARMACIES: Pharmacy[] = [
  { key: 'ph0', km: 0.6, hours: { kind: 'until', t: '23:00' }, phone: '03-555-0141' },
  { key: 'ph1', km: 1.4, hours: { kind: 'until', t: '22:00' }, phone: '03-555-0188' },
  { key: 'ph2', km: 2.1, hours: { kind: 'closes', t: '19:00' }, phone: '03-555-0102' },
  { key: 'ph3', km: 4.8, hours: { kind: '24h' }, phone: '03-555-0199' },
];

// Class names, group titles and notes are translated in i18n (cls_*, grp_*, grpNote_*).
export const MED_CLASSES: MedClass[] = ['dapt', 'anticoag', 'bb', 'acei', 'statin', 'hf', 'diur', 'bp', 'lipid', 'rhythm', 'angina', 'ppi', 'diab', 'other'];

/** Classes where a missed dose is dangerous: faster alerts and the hospital fallback. */
export const CRITICAL_CLASSES: MedClass[] = ['dapt', 'anticoag'];

export const CLASS_COLOR: Record<MedClass, string> = {
  dapt: '#d7261e',
  anticoag: '#b0124f',
  bb: '#2f6fdb',
  acei: '#c27a00',
  statin: '#7b4bd1',
  hf: '#0f7c8c',
  diur: '#2a9bd8',
  bp: '#d9822b',
  lipid: '#9b6ad6',
  rhythm: '#c2185b',
  angina: '#e0533d',
  ppi: '#4f8f3a',
  diab: '#3a6f8f',
  other: '#6f5d63',
};

export type CatalogItem = { id: string; name: string; brand?: string; doses: string[]; times: string[]; p2y12?: boolean };
export type CatalogGroup = { g: Exclude<MedClass, 'other'>; core: boolean; items: CatalogItem[] };

const AM = ['08:00'];
const PM = ['20:00'];
const BID = ['08:00', '20:00'];

export const CATALOG: CatalogGroup[] = [
  {
    g: 'dapt',
    core: true,
    items: [
      { id: 'asa', name: 'Aspirin', brand: 'Micropirin', doses: ['75 mg', '100 mg'], times: AM },
      { id: 'clo', name: 'Clopidogrel', brand: 'Plavix', doses: ['75 mg'], times: AM, p2y12: true },
      { id: 'pra', name: 'Prasugrel', brand: 'Effient', doses: ['5 mg', '10 mg'], times: AM, p2y12: true },
      { id: 'tic', name: 'Ticagrelor', brand: 'Brilinta', doses: ['60 mg', '90 mg'], times: BID, p2y12: true },
    ],
  },
  {
    g: 'bb',
    core: true,
    items: [
      { id: 'bis', name: 'Bisoprolol', brand: 'Cardiloc', doses: ['1.25 mg', '2.5 mg', '5 mg', '10 mg'], times: AM },
      { id: 'met', name: 'Metoprolol', brand: 'Lopressor', doses: ['25 mg', '50 mg', '100 mg'], times: AM },
      { id: 'car', name: 'Carvedilol', doses: ['3.125 mg', '6.25 mg', '12.5 mg', '25 mg'], times: BID },
      { id: 'neb', name: 'Nebivolol', brand: 'Nebilet', doses: ['2.5 mg', '5 mg'], times: AM },
    ],
  },
  {
    g: 'acei',
    core: true,
    items: [
      { id: 'ram', name: 'Ramipril', brand: 'Tritace', doses: ['1.25 mg', '2.5 mg', '5 mg', '10 mg'], times: AM },
      { id: 'ena', name: 'Enalapril', brand: 'Enaladex', doses: ['5 mg', '10 mg', '20 mg'], times: BID },
      { id: 'per', name: 'Perindopril', brand: 'Coversyl', doses: ['2.5 mg', '5 mg', '10 mg'], times: AM },
      { id: 'los', name: 'Losartan', brand: 'Ocsaar', doses: ['25 mg', '50 mg', '100 mg'], times: AM },
      { id: 'val', name: 'Valsartan', brand: 'Diovan', doses: ['40 mg', '80 mg', '160 mg'], times: BID },
      { id: 'can', name: 'Candesartan', brand: 'Atacand', doses: ['4 mg', '8 mg', '16 mg'], times: AM },
    ],
  },
  {
    g: 'statin',
    core: true,
    items: [
      { id: 'ato', name: 'Atorvastatin', brand: 'Lipitor', doses: ['20 mg', '40 mg', '80 mg'], times: PM },
      { id: 'ros', name: 'Rosuvastatin', brand: 'Crestor', doses: ['10 mg', '20 mg', '40 mg'], times: PM },
      { id: 'sim', name: 'Simvastatin', brand: 'Simovil', doses: ['20 mg', '40 mg'], times: PM },
      { id: 'pva', name: 'Pravastatin', doses: ['20 mg', '40 mg'], times: PM },
    ],
  },
  {
    g: 'anticoag',
    core: false,
    items: [
      { id: 'api', name: 'Apixaban', brand: 'Eliquis', doses: ['2.5 mg', '5 mg'], times: BID },
      { id: 'riv', name: 'Rivaroxaban', brand: 'Xarelto', doses: ['10 mg', '15 mg', '20 mg'], times: PM },
      { id: 'edo', name: 'Edoxaban', brand: 'Lixiana', doses: ['30 mg', '60 mg'], times: AM },
      { id: 'dab', name: 'Dabigatran', brand: 'Pradaxa', doses: ['110 mg', '150 mg'], times: BID },
      { id: 'war', name: 'Warfarin', brand: 'Coumadin', doses: ['1 mg', '2.5 mg', '5 mg', 'By INR'], times: PM },
    ],
  },
  {
    g: 'hf',
    core: false,
    items: [
      { id: 'sv', name: 'Sacubitril/valsartan', brand: 'Entresto', doses: ['24/26 mg', '49/51 mg', '97/103 mg'], times: BID },
      { id: 'emp', name: 'Empagliflozin', brand: 'Jardiance', doses: ['10 mg', '25 mg'], times: AM },
      { id: 'dap', name: 'Dapagliflozin', brand: 'Forxiga', doses: ['10 mg'], times: AM },
      { id: 'iva', name: 'Ivabradine', brand: 'Coralan', doses: ['2.5 mg', '5 mg', '7.5 mg'], times: BID },
    ],
  },
  {
    g: 'diur',
    core: false,
    items: [
      { id: 'fur', name: 'Furosemide', brand: 'Fusid', doses: ['20 mg', '40 mg', '80 mg'], times: AM },
      { id: 'spi', name: 'Spironolactone', brand: 'Aldactone', doses: ['12.5 mg', '25 mg', '50 mg'], times: AM },
      { id: 'epl', name: 'Eplerenone', brand: 'Inspra', doses: ['25 mg', '50 mg'], times: AM },
      { id: 'hct', name: 'Hydrochlorothiazide', doses: ['12.5 mg', '25 mg'], times: AM },
      { id: 'chl', name: 'Chlorthalidone', doses: ['12.5 mg', '25 mg'], times: AM },
    ],
  },
  {
    g: 'bp',
    core: false,
    items: [
      { id: 'aml', name: 'Amlodipine', brand: 'Norvasc', doses: ['2.5 mg', '5 mg', '10 mg'], times: AM },
      { id: 'lec', name: 'Lercanidipine', brand: 'Zanidip', doses: ['10 mg', '20 mg'], times: AM },
      { id: 'dil', name: 'Diltiazem', doses: ['60 mg', '120 mg', '180 mg', '240 mg'], times: AM },
      { id: 'ver', name: 'Verapamil', doses: ['40 mg', '80 mg', '120 mg', '240 mg'], times: AM },
      { id: 'dox', name: 'Doxazosin', brand: 'Cadex', doses: ['2 mg', '4 mg'], times: PM },
    ],
  },
  {
    g: 'lipid',
    core: false,
    items: [
      { id: 'eze', name: 'Ezetimibe', brand: 'Ezetrol', doses: ['10 mg'], times: PM },
      { id: 'fen', name: 'Fenofibrate', brand: 'Lipanthyl', doses: ['145 mg', '200 mg'], times: PM },
    ],
  },
  {
    g: 'rhythm',
    core: false,
    items: [
      { id: 'ami', name: 'Amiodarone', brand: 'Procor', doses: ['100 mg', '200 mg'], times: AM },
      { id: 'dig', name: 'Digoxin', doses: ['0.125 mg', '0.25 mg'], times: AM },
      { id: 'sot', name: 'Sotalol', doses: ['40 mg', '80 mg'], times: BID },
      { id: 'fle', name: 'Flecainide', brand: 'Tambocor', doses: ['50 mg', '100 mg'], times: BID },
    ],
  },
  {
    g: 'angina',
    core: false,
    items: [
      { id: 'ism', name: 'Isosorbide mononitrate', brand: 'Monocord', doses: ['20 mg', '50 mg'], times: AM },
      { id: 'ran', name: 'Ranolazine', brand: 'Ranexa', doses: ['375 mg', '500 mg', '750 mg'], times: BID },
    ],
  },
  {
    g: 'ppi',
    core: false,
    items: [
      { id: 'ome', name: 'Omeprazole', brand: 'Omepradex', doses: ['20 mg', '40 mg'], times: AM },
      { id: 'pan', name: 'Pantoprazole', brand: 'Controloc', doses: ['20 mg', '40 mg'], times: AM },
      { id: 'eso', name: 'Esomeprazole', brand: 'Nexium', doses: ['20 mg', '40 mg'], times: AM },
    ],
  },
  {
    g: 'diab',
    core: false,
    items: [
      { id: 'mtf', name: 'Metformin', brand: 'Glucomin', doses: ['500 mg', '850 mg', '1000 mg'], times: BID },
      { id: 'sit', name: 'Sitagliptin', brand: 'Januvia', doses: ['50 mg', '100 mg'], times: AM },
      { id: 'sme', name: 'Semaglutide tablet', brand: 'Rybelsus', doses: ['3 mg', '7 mg', '14 mg'], times: AM },
    ],
  },
];

export const CATALOG_BY_ID: Record<string, CatalogItem & { cls: MedClass }> = Object.fromEntries(
  CATALOG.flatMap((c) => c.items.map((i) => [i.id, { ...i, cls: c.g }])),
);

export const displayName = (i: CatalogItem) => (i.brand ? `${i.name} (${i.brand})` : i.name);

/** Case-insensitive search on generic and brand names. */
export function searchCatalog(q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return Object.values(CATALOG_BY_ID).filter((i) => i.name.toLowerCase().includes(s) || !!i.brand?.toLowerCase().includes(s));
}

export const TIME_SLOTS = ['08:00', '14:00', '20:00', '22:00'] as const;
