// Greenway Market floorplan data, catalog, walkway graph, and demo presets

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
  width: 640,
  height: 285,
};

export const ENTRANCE_POS = { x: 140, y: 238 };
export const CHECKOUT_POS = { x: 326, y: 238 };

// Aisle layout matching the Greenway Market ground floor prototype
export const AISLES = [
  { id: '01', label: 'Snacks', x: 180, y: 92, w: 36, h: 112 },
  { id: '02', label: 'Pantry', x: 252, y: 92, w: 36, h: 112 },
  { id: '03', label: 'Pasta',  x: 324, y: 92, w: 36, h: 112 },
  { id: '04', label: 'Cereal', x: 396, y: 92, w: 36, h: 112 },
  { id: '05', label: 'Milk',   x: 468, y: 92, w: 36, h: 112 },
  { id: '06', label: 'Frozen', x: 540, y: 92, w: 36, h: 112 },
];

export const ZONES = {
  produceP1: { id: 'P1', label: 'P1', x: 20, y: 78, w: 80, h: 56 },
  produceP2: { id: 'P2', label: 'P2', x: 20, y: 150, w: 80, h: 56 },
  bakery:    { id: 'B1', label: 'BAKERY · B1', x: 156, y: 18, w: 152, h: 42 },
  dairy:     { id: 'D1', label: 'DAIRY · D1',  x: 436, y: 18, w: 172, h: 42 },
  checkouts: [
    { x: 268, y: 248, w: 32, h: 11 },
    { x: 310, y: 248, w: 32, h: 11 },
    { x: 352, y: 248, w: 32, h: 11 },
  ],
};

// Walkable orthogonal corridors used by shortest-path routing and cart movement
export const WALKWAY_SEGMENTS = [
  // Horizontal main concourses
  { id: 'H_TOP', x1: 140, y1: 69,  x2: 602, y2: 69  },
  { id: 'H_BOT', x1: 112, y1: 238, x2: 602, y2: 238 },
  // Vertical walkways between departments and aisles
  { id: 'V0', x1: 140, y1: 69, x2: 140, y2: 238 }, // Produce <-> Aisle 01
  { id: 'V1', x1: 234, y1: 69, x2: 234, y2: 238 }, // Aisle 01 <-> 02
  { id: 'V2', x1: 306, y1: 69, x2: 306, y2: 238 }, // Aisle 02 <-> 03
  { id: 'V3', x1: 378, y1: 69, x2: 378, y2: 238 }, // Aisle 03 <-> 04
  { id: 'V4', x1: 450, y1: 69, x2: 450, y2: 238 }, // Aisle 04 <-> 05
  { id: 'V5', x1: 522, y1: 69, x2: 522, y2: 238 }, // Aisle 05 <-> 06
  { id: 'V6', x1: 602, y1: 69, x2: 602, y2: 238 }, // Right of Aisle 06
];

// Full Greenway Market product catalog (first 6 match the sample paper list)
export const CATALOG = [
  {
    id: 'bananas',
    name: 'Bananas',
    qty: '6 pieces',
    shortLocation: 'Produce P1',
    category: 'Fresh produce',
    zoneHeader: 'PRODUCE · P1',
    shelfDetail: 'Bay 03 · Middle tier',
    lookFor: 'Loose bananas',
    pin: { x: 116, y: 106 },
    accessPoint: { x: 140, y: 106 },
  },
  {
    id: 'avocados',
    name: 'Avocados',
    qty: '2 pieces',
    shortLocation: 'Produce P2',
    category: 'Fresh produce',
    zoneHeader: 'PRODUCE · P2',
    shelfDetail: 'Bay 01 · Top crate',
    lookFor: 'Ripe Hass avocados',
    pin: { x: 116, y: 178 },
    accessPoint: { x: 140, y: 178 },
  },
  {
    id: 'sourdough',
    name: 'Sourdough bread',
    qty: '1 loaf',
    shortLocation: 'Bakery B1',
    category: 'Fresh bakery',
    zoneHeader: 'BAKERY · B1',
    shelfDetail: 'Rack 02 · Warm shelf',
    lookFor: 'Paper-wrapped country loaf',
    pin: { x: 274, y: 67 },
    accessPoint: { x: 274, y: 69 },
  },
  {
    id: 'penne',
    name: 'Penne pasta',
    qty: '500 g',
    shortLocation: 'Aisle 03',
    category: 'Dry goods',
    zoneHeader: 'AISLE 03 · PASTA',
    shelfDetail: 'Bay 04 · Eye level',
    lookFor: 'Blue bronze-die box',
    pin: { x: 373, y: 148 },
    accessPoint: { x: 378, y: 148 },
  },
  {
    id: 'oat-milk',
    name: 'Oat milk',
    qty: '1 litre',
    shortLocation: 'Aisle 05',
    category: 'Plant dairy',
    zoneHeader: 'AISLE 05 · MILK',
    shelfDetail: 'Bay 02 · Chilled door',
    lookFor: 'Barista original carton',
    pin: { x: 517, y: 148 },
    accessPoint: { x: 522, y: 148 },
  },
  {
    id: 'greek-yogurt',
    name: 'Greek yogurt',
    qty: '500 g',
    shortLocation: 'Dairy D1',
    category: 'Chilled dairy',
    zoneHeader: 'DAIRY · D1',
    shelfDetail: 'Case 04 · Second shelf',
    lookFor: 'Plain 5% white tub',
    pin: { x: 520, y: 67 },
    accessPoint: { x: 520, y: 69 },
  },
  // Additional Greenway Market catalog items for list customization & expanded scenarios
  {
    id: 'tortilla-chips',
    name: 'Tortilla chips',
    qty: '300 g',
    shortLocation: 'Aisle 01',
    category: 'Snacks',
    zoneHeader: 'AISLE 01 · SNACKS',
    shelfDetail: 'Bay 02 · Top shelf',
    lookFor: 'Sea salt stone-ground bag',
    pin: { x: 229, y: 124 },
    accessPoint: { x: 234, y: 124 },
  },
  {
    id: 'roasted-almonds',
    name: 'Roasted almonds',
    qty: '250 g',
    shortLocation: 'Aisle 01',
    category: 'Snacks',
    zoneHeader: 'AISLE 01 · SNACKS',
    shelfDetail: 'Bay 05 · Middle shelf',
    lookFor: 'Kraft resealable pouch',
    pin: { x: 229, y: 172 },
    accessPoint: { x: 234, y: 172 },
  },
  {
    id: 'olive-oil',
    name: 'Extra virgin olive oil',
    qty: '750 ml',
    shortLocation: 'Aisle 02',
    category: 'Pantry staples',
    zoneHeader: 'AISLE 02 · PANTRY',
    shelfDetail: 'Bay 01 · Lower shelf',
    lookFor: 'Dark green glass bottle',
    pin: { x: 301, y: 122 },
    accessPoint: { x: 306, y: 122 },
  },
  {
    id: 'crushed-tomatoes',
    name: 'Crushed tomatoes',
    qty: '2 cans',
    shortLocation: 'Aisle 02',
    category: 'Pantry staples',
    zoneHeader: 'AISLE 02 · PANTRY',
    shelfDetail: 'Bay 04 · Middle shelf',
    lookFor: 'Red San Marzano tins',
    pin: { x: 301, y: 170 },
    accessPoint: { x: 306, y: 170 },
  },
  {
    id: 'honey-granola',
    name: 'Honey oat granola',
    qty: '400 g',
    shortLocation: 'Aisle 04',
    category: 'Breakfast',
    zoneHeader: 'AISLE 04 · CEREAL',
    shelfDetail: 'Bay 02 · Eye level',
    lookFor: 'Beige cluster bag',
    pin: { x: 445, y: 132 },
    accessPoint: { x: 450, y: 132 },
  },
  {
    id: 'frozen-berries',
    name: 'Mixed frozen berries',
    qty: '600 g',
    shortLocation: 'Aisle 06',
    category: 'Frozen foods',
    zoneHeader: 'AISLE 06 · FROZEN',
    shelfDetail: 'Freezer 03 · Glass door',
    lookFor: 'Purple organic berry pouch',
    pin: { x: 590, y: 142 },
    accessPoint: { x: 602, y: 142 },
  },
  {
    id: 'free-range-eggs',
    name: 'Free-range eggs',
    qty: '12 pack',
    shortLocation: 'Dairy D1',
    category: 'Chilled dairy',
    zoneHeader: 'DAIRY · D1',
    shelfDetail: 'Case 01 · Bottom shelf',
    lookFor: 'Recycled cardboard carton',
    pin: { x: 462, y: 67 },
    accessPoint: { x: 462, y: 69 },
  },
  {
    id: 'butter-croissants',
    name: 'Butter croissants',
    qty: '4 pack',
    shortLocation: 'Bakery B1',
    category: 'Fresh bakery',
    zoneHeader: 'BAKERY · B1',
    shelfDetail: 'Case 01 · Pastry dome',
    lookFor: 'Clear clamshell box',
    pin: { x: 204, y: 67 },
    accessPoint: { x: 204, y: 69 },
  },
  {
    id: 'honeycrisp-apples',
    name: 'Honeycrisp apples',
    qty: '4 pieces',
    shortLocation: 'Produce P1',
    category: 'Fresh produce',
    zoneHeader: 'PRODUCE · P1',
    shelfDetail: 'Bay 01 · Front bin',
    lookFor: 'Red speckled loose apples',
    pin: { x: 116, y: 88 },
    accessPoint: { x: 140, y: 88 },
  },
  {
    id: 'baby-spinach',
    name: 'Organic baby spinach',
    qty: '200 g',
    shortLocation: 'Produce P2',
    category: 'Fresh produce',
    zoneHeader: 'PRODUCE · P2',
    shelfDetail: 'Cooler 02 · Eye level',
    lookFor: 'Clear salad tub',
    pin: { x: 116, y: 196 },
    accessPoint: { x: 140, y: 196 },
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

export const LARGE_TRIP_IDS = [
  'bananas',
  'avocados',
  'sourdough',
  'tortilla-chips',
  'olive-oil',
  'penne',
  'honey-granola',
  'oat-milk',
  'greek-yogurt',
  'frozen-berries',
];

export function getCatalogItem(id) {
  return CATALOG.find((item) => item.id === id) || null;
}

// Create a reasonable Greenway Market location for any custom typed grocery item
export function createCustomItem(rawName) {
  const name = rawName.trim();
  const lower = name.toLowerCase();

  let placement = {
    shortLocation: 'Aisle 02',
    category: 'Pantry staples',
    zoneHeader: 'AISLE 02 · PANTRY',
    shelfDetail: 'Bay 03 · Middle shelf',
    lookFor: `${name} display`,
    pin: { x: 301, y: 146 },
    accessPoint: { x: 306, y: 146 },
  };

  if (/apple|lettuce|tomato|berry|berries|lemon|lime|onion|garlic|carrot|pepper|herb|salad|fruit|veg|broccoli|cucumber|grape/.test(lower)) {
    placement = {
      shortLocation: 'Produce P2',
      category: 'Fresh produce',
      zoneHeader: 'PRODUCE · P2',
      shelfDetail: 'Bay 02 · Fresh display',
      lookFor: `Fresh ${name.toLowerCase()}`,
      pin: { x: 116, y: 162 },
      accessPoint: { x: 140, y: 162 },
    };
  } else if (/bread|bagel|muffin|cake|roll|bun|baguette|pastry|cookie/.test(lower)) {
    placement = {
      shortLocation: 'Bakery B1',
      category: 'Fresh bakery',
      zoneHeader: 'BAKERY · B1',
      shelfDetail: 'Rack 03 · Artisan counter',
      lookFor: `Fresh baked ${name.toLowerCase()}`,
      pin: { x: 238, y: 67 },
      accessPoint: { x: 238, y: 69 },
    };
  } else if (/cheese|butter|cream|egg|kefir|yogurt/.test(lower)) {
    placement = {
      shortLocation: 'Dairy D1',
      category: 'Chilled dairy',
      zoneHeader: 'DAIRY · D1',
      shelfDetail: 'Case 02 · Middle shelf',
      lookFor: `Chilled ${name.toLowerCase()}`,
      pin: { x: 492, y: 67 },
      accessPoint: { x: 492, y: 69 },
    };
  } else if (/chip|cracker|nut|popcorn|pretzel|chocolate|candy|snack|bar/.test(lower)) {
    placement = {
      shortLocation: 'Aisle 01',
      category: 'Snacks',
      zoneHeader: 'AISLE 01 · SNACKS',
      shelfDetail: 'Bay 03 · Eye level',
      lookFor: `${name} shelf tag`,
      pin: { x: 229, y: 148 },
      accessPoint: { x: 234, y: 148 },
    };
  } else if (/pasta|spaghetti|noodle|macaroni|sauce|rice|quinoa/.test(lower)) {
    placement = {
      shortLocation: 'Aisle 03',
      category: 'Dry goods',
      zoneHeader: 'AISLE 03 · PASTA',
      shelfDetail: 'Bay 02 · Middle tier',
      lookFor: `${name} pack`,
      pin: { x: 373, y: 122 },
      accessPoint: { x: 378, y: 122 },
    };
  } else if (/cereal|oat|granola|muesli|pancake|syrup|coffee|tea/.test(lower)) {
    placement = {
      shortLocation: 'Aisle 04',
      category: 'Breakfast',
      zoneHeader: 'AISLE 04 · CEREAL',
      shelfDetail: 'Bay 04 · Middle shelf',
      lookFor: `${name} box`,
      pin: { x: 445, y: 162 },
      accessPoint: { x: 450, y: 162 },
    };
  } else if (/milk|juice|water|soda|sparkling|drink|kombucha/.test(lower)) {
    placement = {
      shortLocation: 'Aisle 05',
      category: 'Beverages',
      zoneHeader: 'AISLE 05 · MILK',
      shelfDetail: 'Bay 04 · Chilled section',
      lookFor: `${name} carton`,
      pin: { x: 517, y: 174 },
      accessPoint: { x: 522, y: 174 },
    };
  } else if (/frozen|ice cream|pizza|peas|waffle|sorbet/.test(lower)) {
    placement = {
      shortLocation: 'Aisle 06',
      category: 'Frozen foods',
      zoneHeader: 'AISLE 06 · FROZEN',
      shelfDetail: 'Freezer 04 · Middle shelf',
      lookFor: `Frozen ${name.toLowerCase()}`,
      pin: { x: 590, y: 168 },
      accessPoint: { x: 602, y: 168 },
    };
  }

  return {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    qty: '1 item',
    ...placement,
  };
}
