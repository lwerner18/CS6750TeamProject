// Greenway Market floorplan data, expanded 9-aisle catalog, walkway graph, and demo presets

export const STORE_INFO = {
  brand: 'aisle',
  cartId: 'CART 024',
  hardwareLabel: 'SMART CART 024',
  storeName: 'Greenway Market',
  branchLabel: 'Riverside · Demo store',
  floorLabel: 'GROUND FLOOR',
  battery: '92%',
};

export const MAP_VIEWBOX = {
  width: 780,
  height: 350,
};

export const ENTRANCE_POS = { x: 136, y: 294 };

// Expanded 9-aisle Greenway Market ground floor layout with center cross-aisle (North & South bays)
export const AISLE_BAYS = {
  northY: 96,
  northH: 64,
  southY: 196,
  southH: 64,
};

export const AISLES = [
  { id: '01', label: 'Snacks', sub: 'Chips · Nuts · Bars', x: 168, y: 96, w: 34, h: 164 },
  { id: '02', label: 'Pantry', sub: 'Oils · Cans · Spices', x: 234, y: 96, w: 34, h: 164 },
  { id: '03', label: 'Pasta',  sub: 'Pasta · Rice · Grains', x: 300, y: 96, w: 34, h: 164 },
  { id: '04', label: 'Sauces', sub: 'Sauces · Salsa · Soups', x: 366, y: 96, w: 34, h: 164 },
  { id: '05', label: 'Cereal', sub: 'Oats · Granola · Jam', x: 432, y: 96, w: 34, h: 164 },
  { id: '06', label: 'Coffee', sub: 'Beans · Tea · Cocoa', x: 498, y: 96, w: 34, h: 164 },
  { id: '07', label: 'Drinks', sub: 'Water · Juice · Soda', x: 564, y: 96, w: 34, h: 164 },
  { id: '08', label: 'Milk',   sub: 'Oat · Almond · Fresh', x: 630, y: 96, w: 34, h: 164 },
  { id: '09', label: 'Frozen', sub: 'Berries · Meals · Ice', x: 696, y: 96, w: 34, h: 164 },
];

export const ZONES = {
  produceP1: { id: 'P1', label: 'P1', title: 'FRESH FRUIT', x: 22, y: 74, w: 84, h: 58 },
  produceP2: { id: 'P2', label: 'P2', title: 'GREENS & AVO', x: 22, y: 146, w: 84, h: 58 },
  produceP3: { id: 'P3', label: 'P3', title: 'ROOTS & HERBS', x: 22, y: 218, w: 84, h: 58 },
  bakery:    { id: 'B1', label: 'BAKERY · B1', x: 152, y: 18, w: 162, h: 42 },
  deli:      { id: 'C1', label: 'DELI & CAFE · C1', x: 344, y: 18, w: 156, h: 42 },
  dairy:     { id: 'D1', label: 'DAIRY · D1', x: 530, y: 18, w: 220, h: 42 },
  frontCounters: [
    { x: 280, y: 318, w: 36, h: 12 },
    { x: 328, y: 318, w: 36, h: 12 },
    { x: 376, y: 318, w: 36, h: 12 },
    { x: 424, y: 318, w: 36, h: 12 },
  ],
};

// Walkable orthogonal corridors used by shortest-path routing (includes mid-store cross-aisle H_MID)
export const WALKWAY_SEGMENTS = [
  { id: 'H_TOP', x1: 136, y1: 78,  x2: 754, y2: 78  },
  { id: 'H_MID', x1: 136, y1: 178, x2: 754, y2: 178 },
  { id: 'H_BOT', x1: 114, y1: 294, x2: 754, y2: 294 },
  { id: 'V0', x1: 136, y1: 78, x2: 136, y2: 294 },
  { id: 'V1', x1: 218, y1: 78, x2: 218, y2: 294 },
  { id: 'V2', x1: 284, y1: 78, x2: 284, y2: 294 },
  { id: 'V3', x1: 350, y1: 78, x2: 350, y2: 294 },
  { id: 'V4', x1: 416, y1: 78, x2: 416, y2: 294 },
  { id: 'V5', x1: 482, y1: 78, x2: 482, y2: 294 },
  { id: 'V6', x1: 548, y1: 78, x2: 548, y2: 294 },
  { id: 'V7', x1: 614, y1: 78, x2: 614, y2: 294 },
  { id: 'V8', x1: 680, y1: 78, x2: 680, y2: 294 },
  { id: 'V9', x1: 754, y1: 78, x2: 754, y2: 294 },
];

// Full Greenway Market product catalog (first 6 match the sample paper list)
export const CATALOG = [
  {
    id: 'bananas',
    name: 'Bananas',
    qty: '6 pieces',
    price: 1.89,
    shortLocation: 'Produce P1',
    category: 'Fresh produce',
    zoneHeader: 'PRODUCE · P1',
    shelfDetail: 'Bay 03 · Middle tier',
    lookFor: 'Loose bananas',
    pkgType: 'fruit',
    color: '#e8c93a',
    accent: '#fff3a1',
    pin: { x: 116, y: 103 },
    accessPoint: { x: 136, y: 103 },
  },
  {
    id: 'avocados',
    name: 'Avocados',
    qty: '2 pieces',
    price: 2.99,
    shortLocation: 'Produce P2',
    category: 'Fresh produce',
    zoneHeader: 'PRODUCE · P2',
    shelfDetail: 'Bay 01 · Top crate',
    lookFor: 'Ripe Hass avocados',
    pkgType: 'fruit',
    color: '#3c5733',
    accent: '#8cb565',
    pin: { x: 116, y: 175 },
    accessPoint: { x: 136, y: 175 },
  },
  {
    id: 'sourdough',
    name: 'Sourdough bread',
    qty: '1 loaf',
    price: 5.49,
    shortLocation: 'Bakery B1',
    category: 'Fresh bakery',
    zoneHeader: 'BAKERY · B1',
    shelfDetail: 'Rack 02 · Warm shelf',
    lookFor: 'Paper-wrapped country loaf',
    pkgType: 'loaf',
    color: '#a87442',
    accent: '#efe2cb',
    pin: { x: 204, y: 74 },
    accessPoint: { x: 204, y: 78 },
  },
  {
    id: 'penne',
    name: 'Penne pasta',
    qty: '500 g',
    price: 2.79,
    shortLocation: 'Aisle 03',
    category: 'Dry goods',
    zoneHeader: 'AISLE 03 · PASTA',
    shelfDetail: 'Bay 02 · Eye level',
    lookFor: 'Blue bronze-die box',
    pkgType: 'box',
    color: '#28589c',
    accent: '#cfe1fa',
    pin: { x: 344, y: 132 },
    accessPoint: { x: 350, y: 132 },
  },
  {
    id: 'oat-milk',
    name: 'Oat milk',
    qty: '1 litre',
    price: 4.49,
    shortLocation: 'Aisle 08',
    category: 'Plant dairy',
    zoneHeader: 'AISLE 08 · MILK',
    shelfDetail: 'Bay 02 · Chilled door',
    lookFor: 'Barista original carton',
    pkgType: 'carton',
    color: '#cfc8ba',
    accent: '#2c3c34',
    pin: { x: 674, y: 132 },
    accessPoint: { x: 680, y: 132 },
  },
  {
    id: 'greek-yogurt',
    name: 'Greek yogurt',
    qty: '500 g',
    price: 4.79,
    shortLocation: 'Dairy D1',
    category: 'Chilled dairy',
    zoneHeader: 'DAIRY · D1',
    shelfDetail: 'Case 04 · Second shelf',
    lookFor: 'Plain 5% white tub',
    pkgType: 'tub',
    color: '#eef2f5',
    accent: '#3e6d9c',
    pin: { x: 642, y: 74 },
    accessPoint: { x: 642, y: 78 },
  },
  {
    id: 'tortilla-chips',
    name: 'Tortilla chips',
    qty: '300 g',
    price: 3.99,
    shortLocation: 'Aisle 01',
    category: 'Snacks',
    zoneHeader: 'AISLE 01 · SNACKS',
    shelfDetail: 'Bay 02 · Top shelf',
    lookFor: 'Sea salt stone-ground bag',
    pkgType: 'bag',
    color: '#d9a441',
    accent: '#f8e9be',
    pin: { x: 212, y: 128 },
    accessPoint: { x: 218, y: 128 },
  },
  {
    id: 'roasted-almonds',
    name: 'Roasted almonds',
    qty: '250 g',
    price: 5.99,
    shortLocation: 'Aisle 01',
    category: 'Snacks',
    zoneHeader: 'AISLE 01 · SNACKS',
    shelfDetail: 'Bay 05 · Middle shelf',
    lookFor: 'Kraft resealable pouch',
    pkgType: 'bag',
    color: '#b08b64',
    accent: '#ecdecb',
    pin: { x: 212, y: 228 },
    accessPoint: { x: 218, y: 228 },
  },
  {
    id: 'olive-oil',
    name: 'Extra virgin olive oil',
    qty: '750 ml',
    price: 11.99,
    shortLocation: 'Aisle 02',
    category: 'Pantry staples',
    zoneHeader: 'AISLE 02 · PANTRY',
    shelfDetail: 'Bay 02 · Lower shelf',
    lookFor: 'Dark green glass bottle',
    pkgType: 'bottle',
    color: '#345937',
    accent: '#d2e39c',
    pin: { x: 278, y: 130 },
    accessPoint: { x: 284, y: 130 },
  },
  {
    id: 'crushed-tomatoes',
    name: 'Crushed tomatoes',
    qty: '2 cans',
    price: 4.58,
    shortLocation: 'Aisle 04',
    category: 'Sauces & cans',
    zoneHeader: 'AISLE 04 · SAUCES',
    shelfDetail: 'Bay 05 · Middle shelf',
    lookFor: 'Red San Marzano tins',
    pkgType: 'can',
    color: '#c43b31',
    accent: '#f9d7cf',
    pin: { x: 410, y: 224 },
    accessPoint: { x: 416, y: 224 },
  },
  {
    id: 'honey-granola',
    name: 'Honey oat granola',
    qty: '400 g',
    price: 4.99,
    shortLocation: 'Aisle 05',
    category: 'Breakfast',
    zoneHeader: 'AISLE 05 · CEREAL',
    shelfDetail: 'Bay 02 · Eye level',
    lookFor: 'Beige cluster bag',
    pkgType: 'bag',
    color: '#c79f66',
    accent: '#f5e7cf',
    pin: { x: 476, y: 130 },
    accessPoint: { x: 482, y: 130 },
  },
  {
    id: 'espresso-beans',
    name: 'Whole bean espresso',
    qty: '340 g',
    price: 12.49,
    shortLocation: 'Aisle 06',
    category: 'Coffee & tea',
    zoneHeader: 'AISLE 06 · COFFEE',
    shelfDetail: 'Bay 02 · Top shelf',
    lookFor: 'Matte forest roaster bag',
    pkgType: 'bag',
    color: '#4a3228',
    accent: '#e0c6a8',
    pin: { x: 542, y: 132 },
    accessPoint: { x: 548, y: 132 },
  },
  {
    id: 'sparkling-water',
    name: 'Sparkling mineral water',
    qty: '6 pack',
    price: 5.99,
    shortLocation: 'Aisle 07',
    category: 'Beverages',
    zoneHeader: 'AISLE 07 · DRINKS',
    shelfDetail: 'Bay 05 · Lower tier',
    lookFor: 'Green glass 6-pack',
    pkgType: 'bottle',
    color: '#3f7d6e',
    accent: '#d6f2eb',
    pin: { x: 608, y: 226 },
    accessPoint: { x: 614, y: 226 },
  },
  {
    id: 'frozen-berries',
    name: 'Mixed frozen berries',
    qty: '600 g',
    price: 5.49,
    shortLocation: 'Aisle 09',
    category: 'Frozen foods',
    zoneHeader: 'AISLE 09 · FROZEN',
    shelfDetail: 'Freezer 05 · Glass door',
    lookFor: 'Purple organic berry pouch',
    pkgType: 'bag',
    color: '#6b3e82',
    accent: '#e5d4f0',
    pin: { x: 742, y: 226 },
    accessPoint: { x: 754, y: 226 },
  },
  {
    id: 'roasted-hummus',
    name: 'Roasted garlic hummus',
    qty: '280 g',
    price: 4.29,
    shortLocation: 'Deli C1',
    category: 'Deli & cafe',
    zoneHeader: 'DELI & CAFE · C1',
    shelfDetail: 'Case 02 · Grab & go',
    lookFor: 'Clear round deli tub',
    pkgType: 'tub',
    color: '#d9c29c',
    accent: '#785a3a',
    pin: { x: 408, y: 74 },
    accessPoint: { x: 408, y: 78 },
  },
  {
    id: 'free-range-eggs',
    name: 'Free-range eggs',
    qty: '12 pack',
    price: 5.49,
    shortLocation: 'Dairy D1',
    category: 'Chilled dairy',
    zoneHeader: 'DAIRY · D1',
    shelfDetail: 'Case 01 · Bottom shelf',
    lookFor: 'Recycled cardboard carton',
    pkgType: 'box',
    color: '#b8a996',
    accent: '#e9dfd2',
    pin: { x: 576, y: 74 },
    accessPoint: { x: 576, y: 78 },
  },
  {
    id: 'butter-croissants',
    name: 'Butter croissants',
    qty: '4 pack',
    price: 4.99,
    shortLocation: 'Bakery B1',
    category: 'Fresh bakery',
    zoneHeader: 'BAKERY · B1',
    shelfDetail: 'Case 01 · Pastry dome',
    lookFor: 'Clear clamshell box',
    pkgType: 'tub',
    color: '#c98e47',
    accent: '#f5dfb6',
    pin: { x: 268, y: 74 },
    accessPoint: { x: 268, y: 78 },
  },
  {
    id: 'honeycrisp-apples',
    name: 'Honeycrisp apples',
    qty: '4 pieces',
    price: 3.49,
    shortLocation: 'Produce P1',
    category: 'Fresh produce',
    zoneHeader: 'PRODUCE · P1',
    shelfDetail: 'Bay 01 · Front bin',
    lookFor: 'Red speckled loose apples',
    pkgType: 'fruit',
    color: '#c9413b',
    accent: '#f2c17d',
    pin: { x: 116, y: 84 },
    accessPoint: { x: 136, y: 84 },
  },
  {
    id: 'baby-spinach',
    name: 'Organic baby spinach',
    qty: '200 g',
    price: 3.29,
    shortLocation: 'Produce P3',
    category: 'Fresh produce',
    zoneHeader: 'PRODUCE · P3',
    shelfDetail: 'Cooler 02 · Eye level',
    lookFor: 'Clear salad tub',
    pkgType: 'tub',
    color: '#2e6b38',
    accent: '#a9daa9',
    pin: { x: 116, y: 244 },
    accessPoint: { x: 136, y: 244 },
  },
];

export const DEFAULT_SAMPLE_IDS = [
  'bananas',
  'avocados',
  'sourdough',
  'penne',
  'oat-milk',
  'greek-yogurt',
];

// Handwritten paper-list names shown on Scan (includes one item Greenway Market does not carry)
export const DEFAULT_PAPER_NAMES = [
  'Avocados',
  'Bananas',
  'Sourdough bread',
  'Penne pasta',
  'Greek yogurt',
  'Oat milk',
  'Dragon fruit',
];

export const LARGE_TRIP_IDS = [
  'bananas',
  'avocados',
  'sourdough',
  'tortilla-chips',
  'olive-oil',
  'penne',
  'crushed-tomatoes',
  'espresso-beans',
  'oat-milk',
  'greek-yogurt',
  'frozen-berries',
];

// Common shopper shorthand → catalog ids for typeahead & paper-list matching
const CATALOG_ALIASES = {
  banana: 'bananas',
  bananas: 'bananas',
  avocado: 'avocados',
  avocados: 'avocados',
  bread: 'sourdough',
  sourdough: 'sourdough',
  pasta: 'penne',
  penne: 'penne',
  milk: 'oat-milk',
  'oat milk': 'oat-milk',
  yogurt: 'greek-yogurt',
  'greek yogurt': 'greek-yogurt',
  chips: 'tortilla-chips',
  'tortilla chips': 'tortilla-chips',
  almonds: 'roasted-almonds',
  nuts: 'roasted-almonds',
  oil: 'olive-oil',
  'olive oil': 'olive-oil',
  tomatoes: 'crushed-tomatoes',
  granola: 'honey-granola',
  coffee: 'espresso-beans',
  espresso: 'espresso-beans',
  water: 'sparkling-water',
  sparkling: 'sparkling-water',
  berries: 'frozen-berries',
  'frozen berries': 'frozen-berries',
  hummus: 'roasted-hummus',
  eggs: 'free-range-eggs',
  croissants: 'butter-croissants',
  croissant: 'butter-croissants',
  apples: 'honeycrisp-apples',
  apple: 'honeycrisp-apples',
  spinach: 'baby-spinach',
};

export function getCatalogItem(id) {
  return CATALOG.find((item) => item.id === id) || null;
}

export function isRoutableItem(item) {
  return Boolean(item && item.available !== false && item.accessPoint);
}

export function createUnavailableItem(rawName) {
  const name = String(rawName || '').trim() || 'Unknown item';
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);
  return {
    id: `unavailable-${slug || 'item'}`,
    name,
    qty: '—',
    price: 0,
    available: false,
    shortLocation: 'Not in this store',
    category: 'Unavailable',
    zoneHeader: 'NOT CARRIED',
    shelfDetail: 'No match at Greenway Market',
    lookFor: 'Ask a team member for a substitute',
    pkgType: 'box',
    color: '#9aa39c',
    accent: '#e8ebe6',
    pin: null,
    accessPoint: null,
  };
}

function normalizeQuery(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function matchCatalogItem(rawName) {
  const q = normalizeQuery(rawName);
  if (!q) return null;

  const aliasId = CATALOG_ALIASES[q];
  if (aliasId) {
    const aliasHit = getCatalogItem(aliasId);
    if (aliasHit) return { ...aliasHit, available: true };
  }

  const exact = CATALOG.find((item) => item.name.toLowerCase() === q);
  if (exact) return { ...exact, available: true };

  return null;
}

export function searchCatalog(rawQuery, { excludeIds = [], limit = 8 } = {}) {
  const q = normalizeQuery(rawQuery);
  if (!q) return [];

  const excluded = new Set(excludeIds);
  const scored = [];

  for (const item of CATALOG) {
    if (excluded.has(item.id)) continue;
    const name = item.name.toLowerCase();
    const loc = item.shortLocation.toLowerCase();
    let score = 0;

    if (name === q) score = 100;
    else if (name.startsWith(q)) score = 90;
    else if (name.includes(q)) score = 70;
    else if (CATALOG_ALIASES[q] === item.id) score = 85;
    else {
      const words = name.split(/\s+/);
      if (words.some((w) => w.startsWith(q))) score = 80;
      else if (loc.includes(q)) score = 40;
      else {
        const aliasHit = Object.entries(CATALOG_ALIASES).some(
          ([alias, id]) => id === item.id && alias.startsWith(q)
        );
        if (aliasHit) score = 75;
      }
    }

    if (score > 0) {
      scored.push({ item: { ...item, available: true }, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
  return scored.slice(0, limit).map((row) => row.item);
}

export function matchPaperList(names) {
  return (names || []).map((name) => {
    const matched = matchCatalogItem(name);
    return matched || createUnavailableItem(name);
  });
}

// Free-text add: invent a plausible Greenway Market placement when the shopper types anything
export function createCustomItem(rawName) {
  const name = String(rawName || '').trim() || 'Custom item';
  const lower = name.toLowerCase();

  let placement = {
    shortLocation: 'Aisle 02',
    category: 'Pantry staples',
    zoneHeader: 'AISLE 02 · PANTRY',
    shelfDetail: 'Bay 05 · Middle shelf',
    lookFor: `${name} display`,
    pkgType: 'box',
    color: '#5b8266',
    accent: '#d9ebd9',
    pin: { x: 278, y: 226 },
    accessPoint: { x: 284, y: 226 },
  };

  if (/apple|lettuce|tomato|berry|berries|lemon|lime|onion|garlic|carrot|pepper|herb|salad|fruit|veg|broccoli|cucumber|grape|dragon/.test(lower)) {
    placement = {
      shortLocation: 'Produce P3',
      category: 'Fresh produce',
      zoneHeader: 'PRODUCE · P3',
      shelfDetail: 'Bay 02 · Fresh display',
      lookFor: `Fresh ${name.toLowerCase()}`,
      pkgType: 'fruit',
      color: '#588c44',
      accent: '#cce6ba',
      pin: { x: 116, y: 236 },
      accessPoint: { x: 136, y: 236 },
    };
  } else if (/bread|bagel|muffin|cake|roll|bun|baguette|pastry|cookie/.test(lower)) {
    placement = {
      shortLocation: 'Bakery B1',
      category: 'Fresh bakery',
      zoneHeader: 'BAKERY · B1',
      shelfDetail: 'Rack 03 · Artisan counter',
      lookFor: `Fresh baked ${name.toLowerCase()}`,
      pkgType: 'loaf',
      color: '#b8864a',
      accent: '#f2e0c4',
      pin: { x: 228, y: 74 },
      accessPoint: { x: 228, y: 78 },
    };
  } else if (/deli|sandwich|hummus|soup|chicken|olive|dip|wrap/.test(lower)) {
    placement = {
      shortLocation: 'Deli C1',
      category: 'Deli & cafe',
      zoneHeader: 'DELI & CAFE · C1',
      shelfDetail: 'Counter 01 · Chilled case',
      lookFor: `Fresh ${name.toLowerCase()}`,
      pkgType: 'tub',
      color: '#c9b492',
      accent: '#634d36',
      pin: { x: 400, y: 74 },
      accessPoint: { x: 400, y: 78 },
    };
  } else if (/cheese|butter|cream|egg|kefir|yogurt/.test(lower)) {
    placement = {
      shortLocation: 'Dairy D1',
      category: 'Chilled dairy',
      zoneHeader: 'DAIRY · D1',
      shelfDetail: 'Case 02 · Middle shelf',
      lookFor: `Chilled ${name.toLowerCase()}`,
      pkgType: 'tub',
      color: '#dce7ef',
      accent: '#4a7599',
      pin: { x: 610, y: 74 },
      accessPoint: { x: 610, y: 78 },
    };
  } else if (/chip|cracker|nut|popcorn|pretzel|chocolate|candy|snack|bar/.test(lower)) {
    placement = {
      shortLocation: 'Aisle 01',
      category: 'Snacks',
      zoneHeader: 'AISLE 01 · SNACKS',
      shelfDetail: 'Bay 02 · Eye level',
      lookFor: `${name} shelf tag`,
      pkgType: 'bag',
      color: '#d49a42',
      accent: '#f7e5c3',
      pin: { x: 212, y: 140 },
      accessPoint: { x: 218, y: 140 },
    };
  } else if (/pasta|spaghetti|noodle|macaroni|rice|quinoa|grain/.test(lower)) {
    placement = {
      shortLocation: 'Aisle 03',
      category: 'Dry goods',
      zoneHeader: 'AISLE 03 · PASTA',
      shelfDetail: 'Bay 05 · Middle tier',
      lookFor: `${name} pack`,
      pkgType: 'box',
      color: '#34619c',
      accent: '#d1e1f7',
      pin: { x: 344, y: 224 },
      accessPoint: { x: 350, y: 224 },
    };
  } else if (/sauce|salsa|ketchup|mustard|mayo|broth|marinara|pesto/.test(lower)) {
    placement = {
      shortLocation: 'Aisle 04',
      category: 'Sauces & cans',
      zoneHeader: 'AISLE 04 · SAUCES',
      shelfDetail: 'Bay 02 · Eye level',
      lookFor: `${name} jar`,
      pkgType: 'can',
      color: '#b83c34',
      accent: '#f8d5d0',
      pin: { x: 410, y: 132 },
      accessPoint: { x: 416, y: 132 },
    };
  } else if (/cereal|oat|granola|muesli|pancake|syrup|jam|honey/.test(lower)) {
    placement = {
      shortLocation: 'Aisle 05',
      category: 'Breakfast',
      zoneHeader: 'AISLE 05 · CEREAL',
      shelfDetail: 'Bay 05 · Middle shelf',
      lookFor: `${name} box`,
      pkgType: 'bag',
      color: '#a87d4c',
      accent: '#eedcc4',
      pin: { x: 476, y: 226 },
      accessPoint: { x: 482, y: 226 },
    };
  } else if (/coffee|tea|espresso|matcha|cocoa|roast/.test(lower)) {
    placement = {
      shortLocation: 'Aisle 06',
      category: 'Coffee & tea',
      zoneHeader: 'AISLE 06 · COFFEE',
      shelfDetail: 'Bay 05 · Top shelf',
      lookFor: `${name} bag`,
      pkgType: 'bag',
      color: '#52382b',
      accent: '#e3cbb0',
      pin: { x: 542, y: 224 },
      accessPoint: { x: 548, y: 224 },
    };
  } else if (/water|soda|sparkling|juice|drink|kombucha|lemonade/.test(lower)) {
    placement = {
      shortLocation: 'Aisle 07',
      category: 'Beverages',
      zoneHeader: 'AISLE 07 · DRINKS',
      shelfDetail: 'Bay 02 · Lower shelf',
      lookFor: `${name} bottle`,
      pkgType: 'bottle',
      color: '#3f7d6e',
      accent: '#d6f2eb',
      pin: { x: 608, y: 132 },
      accessPoint: { x: 614, y: 132 },
    };
  } else if (/milk|almond milk|soy milk/.test(lower)) {
    placement = {
      shortLocation: 'Aisle 08',
      category: 'Plant dairy',
      zoneHeader: 'AISLE 08 · MILK',
      shelfDetail: 'Bay 05 · Chilled door',
      lookFor: `${name} carton`,
      pkgType: 'carton',
      color: '#7da1b8',
      accent: '#e1eff7',
      pin: { x: 674, y: 226 },
      accessPoint: { x: 680, y: 226 },
    };
  } else if (/frozen|ice cream|pizza|peas|waffle|sorbet/.test(lower)) {
    placement = {
      shortLocation: 'Aisle 09',
      category: 'Frozen foods',
      zoneHeader: 'AISLE 09 · FROZEN',
      shelfDetail: 'Freezer 02 · Middle shelf',
      lookFor: `Frozen ${name.toLowerCase()}`,
      pkgType: 'bag',
      color: '#634c8c',
      accent: '#e2daf2',
      pin: { x: 742, y: 134 },
      accessPoint: { x: 754, y: 134 },
    };
  }

  const slug = lower.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);
  return {
    id: `custom-${slug || 'item'}-${Date.now().toString(36).slice(-4)}`,
    name,
    qty: '1 item',
    price: 3.99,
    available: true,
    ...placement,
  };
}
