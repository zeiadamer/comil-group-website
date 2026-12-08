/**
 * Comil Group - Mock Product Catalog Data
 * Representative demo products for commercial kitchens and hospitality sectors.
 * All specifications and SKUs are illustrative demonstrations for front-end evaluation.
 */

export const categories = [
  { id: 'all', name_en: 'All Equipment', name_ar: 'Ø¬Ù…ÙŠØ¹ Ø§Ù„Ù…Ø¹Ø¯Ø§Øª' },
  { id: 'cooking', name_en: 'Cooking Equipment', name_ar: 'Ù…Ø¹Ø¯Ø§Øª Ø§Ù„Ø·Ù‡ÙŠ' },
  { id: 'refrigeration', name_en: 'Refrigeration', name_ar: 'Ù…Ø¹Ø¯Ø§Øª Ø§Ù„ØªØ¨Ø±ÙŠØ¯' },
  { id: 'food-prep', name_en: 'Food Preparation', name_ar: 'ØªØ­Ø¶ÙŠØ± Ø§Ù„Ø£ØºØ°ÙŠØ©' },
  { id: 'warewashing', name_en: 'Warewashing', name_ar: 'ØºØ³ÙŠÙ„ Ø§Ù„Ø£ÙˆØ§Ù†ÙŠ' },
  { id: 'bakery', name_en: 'Bakery Equipment', name_ar: 'Ù…Ø¹Ø¯Ø§Øª Ø§Ù„Ù…Ø®Ø§Ø¨Ø²' },
  { id: 'buffet', name_en: 'Buffet & Beverage', name_ar: 'Ø§Ù„Ø¨ÙˆÙÙŠÙ‡ ÙˆØ§Ù„Ù…Ø´Ø±ÙˆØ¨Ø§Øª' },
];

export const products = [
  // ==========================================
  // 1. COOKING EQUIPMENT
  // ==========================================
  {
    id: 'comil-ck-001',
    sku: 'DEMO-CK-6B',
    category: 'cooking',
    name: {
      en: 'Heavy-Duty 6-Burner Gas Range with Convection Oven',
      ar: 'Ù…ÙˆÙ‚Ø¯ ØºØ§Ø² ØªØ¬Ø§Ø±ÙŠ Ø«Ù‚ÙŠÙ„ Ø¨Ù€ 6 Ø´Ø¹Ù„Ø§Øª Ù…Ø¹ ÙØ±Ù† Ø­Ø±Ø§Ø±ÙŠ',
    },
    shortDescription: {
      en: 'Cast-iron open top burners with pilot ignition and an insulated GN 2/1 convection oven base.',
      ar: 'Ø´Ø¹Ù„Ø§Øª Ø¹Ù„ÙˆÙŠØ© Ù…Ù† Ø§Ù„Ø­Ø¯ÙŠØ¯ Ø§Ù„Ø²Ù‡Ø± Ù…Ø¹ Ø¥Ø´Ø¹Ø§Ù„ ØªØ¬Ø±ÙŠØ¨ÙŠ ÙˆÙ‚Ø§Ø¹Ø¯Ø© ÙØ±Ù† Ø­Ø±Ø§Ø±ÙŠ Ù…Ø¹Ø²ÙˆÙ„Ø© Ù‚ÙŠØ§Ø³ GN 2/1.',
    },
    specs: [
      { label_en: 'Power Source', label_ar: 'Ù…ØµØ¯Ø± Ø§Ù„Ø·Ø§Ù‚Ø©', value_en: 'LPG / Natural Gas', value_ar: 'ØºØ§Ø² Ù…Ø³Ø§Ù„ / ØºØ§Ø² Ø·Ø¨ÙŠØ¹ÙŠ' },
      { label_en: 'Burner Capacity', label_ar: 'Ø³Ø¹Ø© Ø§Ù„Ø´Ø¹Ù„Ø§Øª', value_en: '6 x 6.5 kW Burners', value_ar: '6 Ø´Ø¹Ù„Ø§Øª Ã— 6.5 ÙƒÙŠÙ„ÙˆÙˆØ§Ø·' },
      { label_en: 'Construction', label_ar: 'Ù…Ø§Ø¯Ø© Ø§Ù„ØµÙ†Ø¹', value_en: 'AISI 304 Stainless Steel', value_ar: 'ÙÙˆÙ„Ø§Ø° Ù…Ù‚Ø§ÙˆÙ… Ù„Ù„ØµØ¯Ø£ AISI 304' },
    ],
    image: 'assets/images/products/cooking-range.jpg',
    isFeatured: true,
  },
  {
    id: 'comil-ck-002',
    sku: 'DEMO-CK-CM10',
    category: 'cooking',
    name: {
      en: 'Electric Multi-Function Combi Steamer Oven (10 Trays)',
      ar: 'ÙØ±Ù† ÙƒÙˆÙ…Ø¨ÙŠ Ø¨Ø®Ø§Ø±ÙŠ ÙƒÙ‡Ø±Ø¨Ø§Ø¦ÙŠ Ù…ØªØ¹Ø¯Ø¯ Ø§Ù„ÙˆØ¸Ø§Ø¦Ù (10 ØµÙˆØ§Ù†ÙŠ)',
    },
    shortDescription: {
      en: 'Precision direct-injection boilerless steamer with digital programmable touch interface for commercial roasting and baking.',
      ar: 'ÙØ±Ù† Ø¨Ø®Ø§Ø±ÙŠ Ø±Ù‚Ù…ÙŠ Ø¹Ø§Ù„ÙŠ Ø§Ù„Ø¯Ù‚Ø© Ø¨Ù†Ø¸Ø§Ù… Ø§Ù„Ø­Ù‚Ù† Ø§Ù„Ù…Ø¨Ø§Ø´Ø± Ù…Ø¹ ÙˆØ§Ø¬Ù‡Ø© Ù„Ù…Ø³ Ù‚Ø§Ø¨Ù„Ø© Ù„Ù„Ø¨Ø±Ù…Ø¬Ø© Ù„Ù„Ø·Ù‡ÙŠ ÙˆØ§Ù„ØªØ­Ù…ÙŠØ± Ø§Ù„ØªØ¬Ø§Ø±ÙŠ.',
    },
    specs: [
      { label_en: 'Capacity', label_ar: 'Ø§Ù„Ø³Ø¹Ø©', value_en: '10 x GN 1/1 Trays', value_ar: '10 ØµÙˆØ§Ù†ÙŠ Ù‚ÙŠØ§Ø³ GN 1/1' },
      { label_en: 'Temperature Range', label_ar: 'Ù†Ø·Ø§Ù‚ Ø§Ù„Ø­Ø±Ø§Ø±Ø©', value_en: '30Â°C to 300Â°C', value_ar: '30Â° Ø¥Ù„Ù‰ 300Â° Ù…Ø¦ÙˆÙŠØ©' },
      { label_en: 'Electrical Supply', label_ar: 'Ø§Ù„ØªÙŠØ§Ø± Ø§Ù„ÙƒÙ‡Ø±Ø¨Ø§Ø¦ÙŠ', value_en: '400V / 3N / 50Hz (16 kW)', value_ar: '400 ÙÙˆÙ„Øª / 3 ÙØ§Ø² (16 Ùƒ.Ùˆ)' },
    ],
    image: 'assets/images/products/combi-oven.jpg',
    isFeatured: true,
  },
  {
    id: 'comil-rf-001',
    sku: 'DEMO-RF-2DR',
    category: 'refrigeration',
    name: {
      en: 'Two-Door Upright Storage Chiller (1400L, AISI 304)',
      ar: 'Ø«Ù„Ø§Ø¬Ø© ØªØ¨Ø±ÙŠØ¯ Ø±Ø£Ø³ÙŠØ© Ø¨Ø¨Ø§Ø¨ÙŠÙ† Ù…Ù† Ø§Ù„ÙÙˆÙ„Ø§Ø° Ø§Ù„Ù…Ù‚Ø§ÙˆÙ… Ù„Ù„ØµØ¯Ø£ (1400 Ù„ØªØ±)',
    },
    shortDescription: {
      en: 'Ventilated tropicalized refrigeration system with self-closing insulated doors for heavy hotel kitchen duty.',
      ar: 'Ù†Ø¸Ø§Ù… ØªØ¨Ø±ÙŠØ¯ Ø¨Ø§Ù„Ù‡ÙˆØ§Ø¡ Ø§Ù„Ù…Ø¯ÙÙˆØ¹ Ù…Ù„Ø§Ø¦Ù… Ù„Ù„Ù…Ù†Ø§Ø® Ø§Ù„Ø­Ø§Ø± Ù…Ø¹ Ø£Ø¨ÙˆØ§Ø¨ Ø°Ø§ØªÙŠØ© Ø§Ù„Ø¥ØºÙ„Ø§Ù‚ Ù„Ù„Ø§Ø³ØªØ®Ø¯Ø§Ù… Ø§Ù„ÙÙ†Ø¯Ù‚ÙŠ Ø§Ù„Ø´Ø§Ù‚.',
    },
    specs: [
      { label_en: 'Internal Volume', label_ar: 'Ø§Ù„Ø­Ø¬Ù… Ø§Ù„Ø¯Ø§Ø®Ù„ÙŠ', value_en: '1400 Liters (Gross)', value_ar: '1400 Ù„ØªØ± (Ø¥Ø¬Ù…Ø§Ù„ÙŠ)' },
      { label_en: 'Temperature Range', label_ar: 'Ù†Ø·Ø§Ù‚ Ø§Ù„ØªØ¨Ø±ÙŠØ¯', value_en: '-2Â°C to +8Â°C', value_ar: '-2Â° Ø¥Ù„Ù‰ +8Â° Ù…Ø¦ÙˆÙŠØ©' },
      { label_en: 'Refrigerant', label_ar: 'ØºØ§Ø² Ø§Ù„ØªØ¨Ø±ÙŠØ¯', value_en: 'Eco R290 Hydrocarbon', value_ar: 'ØºØ§Ø² R290 Ø§Ù„ØµØ¯ÙŠÙ‚ Ù„Ù„Ø¨ÙŠØ¦Ø©' },
    ],
    image: 'assets/images/products/refrigerator.jpg',
    isFeatured: true,
  },
  {
    id: 'comil-fp-001',
    sku: 'DEMO-FP-MX40',
    category: 'food-prep',
    name: {
      en: 'Heavy-Duty Commercial Planetary Mixer (40L Capacity)',
      ar: 'Ø®Ù„Ø§Ø· ÙˆØ¹Ø¬Ø§Ù† ÙƒÙˆÙƒØ¨ÙŠ ØªØ¬Ø§Ø±ÙŠ Ø«Ù‚ÙŠÙ„ (Ø³Ø¹Ø© 40 Ù„ØªØ±)',
    },
    shortDescription: {
      en: 'Three-speed gear-driven planetary mixer equipped with stainless steel bowl, dough hook, flat beater, and wire whip.',
      ar: 'Ø®Ù„Ø§Ø· ÙƒÙˆÙƒØ¨ÙŠ Ø¨Ø«Ù„Ø§Ø« Ø³Ø±Ø¹Ø§Øª ÙˆØªØ±ÙˆØ³ Ù…ÙŠÙƒØ§Ù†ÙŠÙƒÙŠØ© Ø«Ù‚ÙŠÙ„Ø© Ù…Ø²ÙˆØ¯ Ø¨ÙˆØ¹Ø§Ø¡ Ø³ØªØ§Ù†Ù„Ø³ Ø³ØªÙŠÙ„ ÙˆØ®Ø·Ø§Ù Ø¹Ø¬ÙŠÙ† ÙˆÙ…Ø¶Ø±Ø¨ ÙˆØ³Ù„Ùƒ Ø®ÙÙ‚.',
    },
    specs: [
      { label_en: 'Bowl Volume', label_ar: 'Ø³Ø¹Ø© Ø§Ù„ÙˆØ¹Ø§Ø¡', value_en: '40 Liters', value_ar: '40 Ù„ØªØ±' },
      { label_en: 'Motor Power', label_ar: 'Ù‚Ø¯Ø±Ø© Ø§Ù„Ù…Ø­Ø±Ùƒ', value_en: '1.5 kW / 2 HP', value_ar: '1.5 ÙƒÙŠÙ„ÙˆÙˆØ§Ø· / 2 Ø­ØµØ§Ù†' },
      { label_en: 'Attachments', label_ar: 'Ø§Ù„Ù…Ù„Ø­Ù‚Ø§Øª', value_en: 'Hook, Beater, Whisk included', value_ar: 'Ø®Ø·Ø§ÙØŒ Ù…Ø¶Ø±Ø¨ØŒ ÙˆØ³Ù„Ùƒ Ø®ÙÙ‚' },
    ],
    image: 'assets/images/products/mixer.jpg',
    isFeatured: true,
  },
  {
    id: 'comil-ww-001',
    sku: 'DEMO-WW-HD1',
    category: 'warewashing',
    name: {
      en: 'High-Capacity Pass-Through Hood Dishwasher',
      ar: 'ØºØ³Ø§Ù„Ø© Ø£Ø·Ø¨Ø§Ù‚ ØªØ¬Ø§Ø±ÙŠØ© Ø¨Ù†Ø¸Ø§Ù… ØºØ·Ø§Ø¡ Ø§Ù„Ø±ÙØ¹ Ø§Ù„Ù…Ø³ØªÙ…Ø±',
    },
    shortDescription: {
      en: 'Corner or straight pass-through dishwasher with insulated hood, built-in rinse booster pump, and detergent dispensers.',
      ar: 'ØºØ³Ø§Ù„Ø© Ø£Ø·Ø¨Ø§Ù‚ Ø¨Ù†Ø¸Ø§Ù… Ø§Ù„ØºØ·Ø§Ø¡ Ø§Ù„Ù…Ù†Ø²Ù„Ù‚ Ù…Ø¹ Ù…Ø¶Ø®Ø© Ø´Ø·Ù Ù…Ø¹Ø²Ø²Ø© ÙˆÙ…ÙˆØ²Ø¹Ø§Øª Ø¢Ù„ÙŠØ© Ù„Ù„ØµØ§Ø¨ÙˆÙ† ÙˆÙ…Ø³Ø§Ø¹Ø¯ Ø§Ù„Ø´Ø·Ù.',
    },
    specs: [
      { label_en: 'Racks per Hour', label_ar: 'Ø§Ù„Ø³Ù„Ø§Ù„ ÙÙŠ Ø§Ù„Ø³Ø§Ø¹Ø©', value_en: 'Up to 60 Racks (1080 plates/h)', value_ar: 'Ø­ØªÙ‰ 60 Ø³Ù„Ø© (1080 Ø·Ø¨Ù‚ / Ø³Ø§Ø¹Ø©)' },
      { label_en: 'Cycle Times', label_ar: 'Ø£Ø²Ù…Ù†Ø© Ø§Ù„Ø¯ÙˆØ±Ø§Øª', value_en: '60 / 90 / 120 seconds', value_ar: '60 / 90 / 120 Ø«Ø§Ù†ÙŠØ©' },
      { label_en: 'Water Consumption', label_ar: 'Ø§Ø³ØªÙ‡Ù„Ø§Ùƒ Ø§Ù„Ù…Ø§Ø¡', value_en: '2.4 Liters / Cycle', value_ar: '2.4 Ù„ØªØ± / Ø¯ÙˆØ±Ø©' },
    ],
    image: 'assets/images/products/hood-dishwasher.svg',
    isFeatured: true,
  },
  {
    id: 'comil-bk-001',
    sku: 'DEMO-BK-DK2',
    category: 'bakery',
    name: {
      en: 'Modular Electric Deck Oven with Stone Hearth (2 Decks)',
      ar: 'ÙØ±Ù† Ø·Ø¨Ù‚Ø§Øª ÙƒÙ‡Ø±Ø¨Ø§Ø¦ÙŠ Ù„Ù„Ø®Ø¨Ø² Ø¨Ù‚Ø§Ø¹Ø¯Ø© Ø­Ø¬Ø±ÙŠØ© (Ø·Ø¨Ù‚ØªØ§Ù†)',
    },
    shortDescription: {
      en: 'Independent top and bottom heat regulators with refractory ceramic baking stones and integral steam generation.',
      ar: 'ØªØ­ÙƒÙ… Ù…Ø³ØªÙ‚Ù„ Ø¨Ø­Ø±Ø§Ø±Ø© Ø§Ù„Ø³Ù‚Ù ÙˆØ§Ù„Ù‚Ø§Ø¹Ø¯Ø© Ù…Ø¹ Ø£Ù„ÙˆØ§Ø­ Ø­Ø¬Ø±ÙŠØ© Ø­Ø±Ø§Ø±ÙŠØ© ÙˆÙ†Ø¸Ø§Ù… Ù…Ø¯Ù…Ø¬ Ù„ØªÙˆÙ„ÙŠØ¯ Ø§Ù„Ø¨Ø®Ø§Ø± Ù„Ù„Ø®Ø¨Ø² Ø§Ù„Ø­Ø±ÙÙŠ.',
    },
    specs: [
      { label_en: 'Deck Capacity', label_ar: 'Ø³Ø¹Ø© Ø§Ù„Ø·Ø¨Ù‚Ø§Øª', value_en: '4 x 600x400 mm Trays', value_ar: '4 ØµÙˆØ§Ù†ÙŠ Ù‚ÙŠØ§Ø³ 600Ã—400 Ù…Ù…' },
      { label_en: 'Hearth Material', label_ar: 'Ø³Ø·Ø­ Ø§Ù„Ø®Ø¨Ø²', value_en: 'Refractory Stone Slabs', value_ar: 'Ø£Ù„ÙˆØ§Ø­ Ø­Ø¬Ø±ÙŠØ© Ø­Ø±Ø§Ø±ÙŠØ© Ù…Ù‚Ø§ÙˆÙ…Ø©' },
      { label_en: 'Max Temperature', label_ar: 'Ø§Ù„Ø­Ø±Ø§Ø±Ø© Ø§Ù„Ù‚ØµÙˆÙ‰', value_en: '400Â°C', value_ar: '400Â° Ù…Ø¦ÙˆÙŠØ©' },
    ],
    image: 'assets/images/products/deck-oven.svg',
    isFeatured: true,
  },
  {
    id: 'comil-bf-001',
    sku: 'DEMO-BF-ESP2',
    category: 'buffet',
    name: {
      en: 'Professional Multi-Group Commercial Espresso System',
      ar: 'Ù…Ø§ÙƒÙŠÙ†Ø© Ù‚Ù‡ÙˆØ© Ø¥Ø³Ø¨Ø±ÙŠØ³Ùˆ ØªØ¬Ø§Ø±ÙŠØ© Ù…ØªØ¹Ø¯Ø¯Ø© Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø§Øª',
    },
    shortDescription: {
      en: 'Volumetric espresso machine featuring PID thermal stability, dual cool-touch steam wands, and high-clearance group heads.',
      ar: 'Ù…Ø§ÙƒÙŠÙ†Ø© Ø¥Ø³Ø¨Ø±ÙŠØ³Ùˆ Ø­Ø¬Ù…ÙŠØ© Ù…ØªØ·ÙˆØ±Ø© Ù…Ø¹ Ù†Ø¸Ø§Ù… ØªØ­ÙƒÙ… Ø­Ø±Ø§Ø±ÙŠ PID ÙˆØ¹ØµÙŠ Ø¨Ø®Ø§Ø± Ø¨Ø§Ø±Ø¯Ø© ÙˆÙ…Ø¬Ù…ÙˆØ¹Ø§Øª Ù…Ø±ØªÙØ¹Ø© Ù„Ù„Ø£ÙƒÙˆØ§Ø¨ Ø§Ù„ÙƒØ¨ÙŠØ±Ø©.',
    },
    specs: [
      { label_en: 'Group Heads', label_ar: 'Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø§Øª', value_en: '2 Groups (Volumetric touchpads)', value_ar: 'Ù…Ø¬Ù…ÙˆØ¹ØªØ§Ù† (Ø£Ø²Ø±Ø§Ø± Ø­Ø¬Ù…ÙŠØ© Ù…Ø¨Ø±Ù…Ø¬Ø©)' },
      { label_en: 'Boiler Volume', label_ar: 'Ø³Ø¹Ø© Ø§Ù„ØºÙ„Ø§ÙŠØ©', value_en: '11 Liters Copper Boiler', value_ar: '11 Ù„ØªØ± Ù†Ø­Ø§Ø³ Ù…Ø¹Ø²ÙˆÙ„' },
      { label_en: 'Power Rating', label_ar: 'Ø§Ù„Ù‚Ø¯Ø±Ø©', value_en: '3.8 kW / 230V Single Phase', value_ar: '3.8 ÙƒÙŠÙ„ÙˆÙˆØ§Ø· / 230 ÙÙˆÙ„Øª' },
    ],
    image: 'assets/images/products/espresso-machine.svg',
    isFeatured: true,
  },
];

/**
 * Backend sync: when the site is served by the Django backend, replace the demo data above
 * with the live catalog from GET /api/catalog/ (managed in the admin panel).
 * The arrays are mutated in place so every importer sees the live data.
 * If the API is unreachable (e.g. opened from file://), the static demo data stays.
 */
async function syncCatalogFromApi() {
  if (typeof fetch !== 'function' || window.location.protocol === 'file:') return;
  try {
    const response = await fetch('/api/catalog/', { headers: { Accept: 'application/json' } });
    if (!response.ok) return;
    const data = await response.json();
    if (!Array.isArray(data.products)) return;   // empty list is valid: the real (new) catalog has no products yet

    const liveCategories = Array.isArray(data.categories) ? data.categories : [];
    categories.splice(1, categories.length - 1, ...liveCategories);
    products.splice(0, products.length, ...data.products);
  } catch (err) {
    /* keep static demo data */
  }
}

await syncCatalogFromApi();

