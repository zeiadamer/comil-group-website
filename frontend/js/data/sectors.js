/**
 * "Main Sectors" cards on the products page.
 * Each card opens the products of the categories listed here (category = the short name in the address,
 * e.g. the category "Pots & Pans" has the name "pots-pans"; you can see it in the admin > Categories > Slug).
 * If no category matches, the words in `q` are searched in the product names instead.
 * Edit this list to match your own categories.
 */
export const SECTORS = {
  buffet:        { en: 'Buffet & Banqueting',          ar: 'البوفيه والولائم',        categories: ['buffet', 'gastronorm-containers'], q: '' },
  bakery:        { en: 'Bakery & Pastry',              ar: 'المخبوزات والحلويات',      categories: ['pastry'], q: 'pastry' },
  tableware:     { en: 'Tableware & Chinaware',        ar: 'أدوات المائدة والصيني',    categories: ['chinaware', 'cutlery'], q: '' },
  butchery:      { en: 'Butchery & Meat Prep',         ar: 'الجزارة وتجهيز اللحوم',    categories: ['knifes', 'knives'], q: 'knife' },
  barista:       { en: 'Barista & Cafe',               ar: 'الباريستا والكافيه',       categories: ['bars-tools', 'bar-tools'], q: 'bar' },
  cooking:       { en: 'Snack & Cooking Equipment',    ar: 'معدات الطهي والسناك',      categories: ['pots-pans', 'kitchen-utensils'], q: 'pan' },
  scales:        { en: 'Scales & Thermometers',        ar: 'الموازين والترمومترات',    categories: [], q: 'scale' },
  warewashing:   { en: 'Hygiene & Sanitation',         ar: 'النظافة والتعقيم',         categories: ['hk-machinery', 'hk-operations-equipment', 'hk-public-area-equipment', 'hk-rooms-equipment', 'steward'], q: 'clean' },
  cookware:      { en: 'Cookware & Stainless Utensils', ar: 'أواني الطهي والستانلس',   categories: ['pots-pans', 'kitchen-utensils'], q: 'pot' },
  refrigeration: { en: 'Refrigeration & Cold Storage', ar: 'التبريد والتخزين البارد',  categories: [], q: 'refrigerat' },
};
