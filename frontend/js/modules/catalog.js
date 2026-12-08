/**
 * Comil Group - Products Catalog Module
 * Phase 3: Filtering, Search, Sorting, URL State Sync, Safe Rendering,
 * and Accessible Commercial Quotation Modal.
 */

import { products, categories } from '../data/products.js';
import { getTranslation, getActiveLanguage } from './i18n.js';
import { escapeHtml } from './escape.js';
import { setProductImage } from './imageUtil.js';
import { SECTORS } from '../data/sectors.js';
import {
  initCartDrawer,
  openCartDrawer,
  renderCartDrawerContent,
  getCartItems,
  saveCartItems,
  updateCartBadge
} from './cartDrawer.js';
import { submitQuote } from './api.js';

export { getCartItems, saveCartItems, updateCartBadge, initCartDrawer, openCartDrawer, renderCartDrawerContent };

// Internal Catalog Filter & Sort State
// Brand names are compared without case, spaces or punctuation ("ID Fine" = "idfine").
const normBrand = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
// Logo files that exist in assets/images/brands (key = normalised brand name)
const BRAND_LOGOS = { arcos: 'arcos', bergam: 'bergam', brema: 'brema', casta: 'casta', cime: 'cime', csa: 'csa', fama: 'fama', fathymahmoud: 'fathy-mahmoud', gastroplast: 'gastroplast', gbg: 'gbg', hepcosteel: 'hepcosteel', hisar: 'hisar', idfine: 'idfine', kalko: 'kalko', kastel: 'kastel', kef: 'kef', kitpro: 'kitpro', loveramics: 'loveramics', mepra: 'mepra', milantoast: 'milantoast', obel: 'obel' };
const CARD_CLASS = 'relative group bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-xl hover:border-amber-500/80 transition-all duration-300 flex items-center justify-center p-3.5 sm:p-5 aspect-[16/11] cursor-pointer focus-visible:ring-2 focus-visible:ring-amber-500';

const catalogState = {
  category: 'all',
  brand: '',
  sector: '',
  page: 1,
  search: '',
  sort: 'featured',
};

let lastTriggerButton = null;

/**
 * Parses URL query parameters to restore state on initial load
 */
export function parseUrlParameters() {
  const params = new URLSearchParams(window.location.search);
  
  // Category parameter
  const categoryParam = params.get('category');
  const validCategory = categories.some((c) => c.id === categoryParam);
  catalogState.category = validCategory ? categoryParam : 'all';

  catalogState.brand = (params.get('brand') || '').trim();
  const sectorParam = params.get('sector') || '';
  catalogState.sector = Object.prototype.hasOwnProperty.call(SECTORS, sectorParam) ? sectorParam : '';
  catalogState.page = Math.max(1, parseInt(params.get('page') || '1', 10) || 1);
  if (catalogState.brand) browseTab = 'brand';

  // Search parameter
  const searchParam = params.get('search');
  catalogState.search = searchParam ? searchParam.trim() : '';

  // Sort parameter
  const sortParam = params.get('sort');
  if (['featured', 'name-asc', 'name-desc'].includes(sortParam)) {
    catalogState.sort = sortParam;
  } else {
    catalogState.sort = 'featured';
  }

  // Open Quote Modal from checkout intent if redirected
  if (params.get('openQuote') === 'cart') {
    setTimeout(() => {
      const cart = getCartItems();
      if (cart.length > 0) {
        const summary = cart.map((i) => `${i.name} (x${i.quantity || 1})`).join(', ');
        const skuList = cart.map((i) => i.sku || 'DEMO').join(', ');
        openQuoteModal(summary, `CART: ${skuList}`, null);
      }
    }, 250);
  }
}

/**
 * Updates URL search parameters to match current state without page reload
 */
export function syncUrlParameters() {
  const url = new URL(window.location.href);

  if (catalogState.category && catalogState.category !== 'all') {
    url.searchParams.set('category', catalogState.category);
  } else {
    url.searchParams.delete('category');
  }

  if (catalogState.sector) {
    url.searchParams.set('sector', catalogState.sector);
  } else {
    url.searchParams.delete('sector');
  }

  if (catalogState.page > 1) {
    url.searchParams.set('page', String(catalogState.page));
  } else {
    url.searchParams.delete('page');
  }

  if (catalogState.brand) {
    url.searchParams.set('brand', catalogState.brand);
  } else {
    url.searchParams.delete('brand');
  }

  if (catalogState.search) {
    url.searchParams.set('search', catalogState.search);
  } else {
    url.searchParams.delete('search');
  }

  if (catalogState.sort && catalogState.sort !== 'featured') {
    url.searchParams.set('sort', catalogState.sort);
  } else {
    url.searchParams.delete('sort');
  }

  window.history.replaceState(null, '', url.toString());
}

/**
 * Filters and sorts products array based on current catalogState
 * @param {string} lang - 'en' | 'ar'
 * @returns {Array}
 */
export function getFilteredProducts(lang = getActiveLanguage()) {
  let list = [...products];

  // 1. Category Filter
  if (catalogState.category && catalogState.category !== 'all') {
    list = list.filter((p) => p.category === catalogState.category);
  }

  if (catalogState.sector) {
    const sec = SECTORS[catalogState.sector];
    const ids = sec.categories.filter((id) => categories.some((c) => c.id === id));
    if (ids.length) {
      list = list.filter((p) => ids.includes(p.category));
    } else if (sec.q) {            // no matching category: look for the keyword in names / brand / category
      const q = sec.q.toLowerCase();
      list = list.filter((p) => `${p.name.en} ${p.name.ar} ${p.brand || ''} ${p.category}`.toLowerCase().includes(q));
    } else {
      list = [];
    }
  }

  if (catalogState.brand) {
    const wanted = normBrand(catalogState.brand);
    list = list.filter((p) => normBrand(p.brand) === wanted);
  }

  // 2. Keyword Search
  if (catalogState.search) {
    const query = catalogState.search.toLowerCase();
    list = list.filter((p) => {
      const nameEn = (p.name.en || '').toLowerCase();
      const nameAr = (p.name.ar || '').toLowerCase();
      const descEn = (p.shortDescription.en || '').toLowerCase();
      const descAr = (p.shortDescription.ar || '').toLowerCase();
      const sku = (p.sku || '').toLowerCase();
      const brand = (p.brand || '').toLowerCase();
      return (
        brand.includes(query) ||
        nameEn.includes(query) ||
        nameAr.includes(query) ||
        descEn.includes(query) ||
        descAr.includes(query) ||
        sku.includes(query)
      );
    });
  }

  // 3. Sorting
  if (catalogState.sort === 'name-asc') {
    list.sort((a, b) => {
      const nameA = a.name[lang] || a.name.en;
      const nameB = b.name[lang] || b.name.en;
      return nameA.localeCompare(nameB, lang === 'ar' ? 'ar' : 'en');
    });
  } else if (catalogState.sort === 'name-desc') {
    list.sort((a, b) => {
      const nameA = a.name[lang] || a.name.en;
      const nameB = b.name[lang] || b.name.en;
      return nameB.localeCompare(nameA, lang === 'ar' ? 'ar' : 'en');
    });
  } else {
    // Default 'featured': featured first, then original order
    list.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
  }

  return list;
}



function handleAddToCart(productId, productName, productSku, btn) {
  const cart = getCartItems();
  const existing = cart.find((item) => item.id === productId);
  if (existing) {
    existing.quantity = (existing.quantity || 1) + 1;
  } else {
    cart.push({ id: productId, name: productName, sku: productSku, quantity: 1 });
  }
  saveCartItems(cart);

  const lang = getActiveLanguage();
  if (btn) {
    const originalText = getTranslation('catalog.addToCart', lang);
    const addedText = `✓ ${getTranslation('catalog.addedToCart', lang)}`;
    btn.textContent = addedText;
    btn.classList.remove('bg-navy-100', 'text-navy-800');
    btn.classList.add('bg-emerald-600', 'text-white');

    setTimeout(() => {
      btn.textContent = originalText;
      btn.classList.remove('bg-emerald-600', 'text-white');
      btn.classList.add('bg-navy-100', 'text-navy-800');
    }, 1200);
  }

  // Open e-commerce Cart Drawer to show added product
  openCartDrawer(btn);
}

/**
 * Safely creates a minimalist 5-column product card DOM element matching the reference layout.
 * Shows ONLY image, product name, and "Add to Cart" button, linking to product-details.html.
 * @param {Object} product
 * @param {string} lang
 * @returns {HTMLElement}
 */
function createProductCard(product, lang) {
  const card = document.createElement('article');
  card.className = 'bg-white rounded-xl border border-navy-100/90 shadow-sm hover:shadow-md hover:border-navy-300 transition-all duration-200 flex flex-col justify-between p-3 sm:p-4 text-center group relative';

  const name = product.name[lang] || product.name.en;
  const detailUrl = `product-details.html?id=${encodeURIComponent(product.id)}`;

  // 1. Image Container (Link to product details page)
  const imgLink = document.createElement('a');
  imgLink.href = detailUrl;
  imgLink.className = 'block aspect-square w-full rounded-lg bg-navy-50/50 p-3 sm:p-4 mb-2.5 flex items-center justify-center overflow-hidden group-hover:scale-[1.03] transition-transform duration-200';
  imgLink.setAttribute('aria-label', name);

  const img = document.createElement('img');
  setProductImage(img, product.image, () => { img.style.display = 'none'; });
  img.alt = name;
  img.loading = 'lazy';
  img.className = 'max-h-full max-w-full object-contain filter drop-shadow-sm transition-transform duration-300';
  imgLink.appendChild(img);
  card.appendChild(imgLink);

  // 2. Product Name (+ brand, when the product has one) — link to product details page
  const titleWrapper = document.createElement('div');
  titleWrapper.className = 'flex-1 flex flex-col items-center justify-center mb-3';

  if (product.brand) {
    const brandTag = document.createElement('span');
    brandTag.className = 'text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide text-amber-600 mb-0.5';
    brandTag.textContent = product.brand;
    titleWrapper.appendChild(brandTag);
  }

  const titleLink = document.createElement('a');
  titleLink.href = detailUrl;
  titleLink.className = 'text-xs sm:text-sm font-bold text-navy-900 group-hover:text-amber-600 transition-colors line-clamp-2 min-h-[2.5rem] flex items-center justify-center leading-snug';
  titleLink.textContent = name;
  titleWrapper.appendChild(titleLink);
  card.appendChild(titleWrapper);

  // 3. Add to Cart Button (أضف إلى السلة)
  const addToCartBtn = document.createElement('button');
  addToCartBtn.type = 'button';
  addToCartBtn.className = 'w-full py-2 px-2 sm:px-3 rounded-full text-[11px] sm:text-xs font-semibold bg-navy-100 hover:bg-navy-900 text-navy-800 hover:text-white transition-all duration-150 focus-visible:ring-2 focus-visible:ring-amber-500 shadow-sm active:scale-95 flex items-center justify-center gap-1 cursor-pointer';
  addToCartBtn.setAttribute('data-action', 'add-to-cart');
  addToCartBtn.setAttribute('data-product-id', product.id);
  addToCartBtn.setAttribute('data-product-sku', product.sku);
  addToCartBtn.setAttribute('data-product-name', name);
  addToCartBtn.textContent = getTranslation('catalog.addToCart', lang);

  card.appendChild(addToCartBtn);

  return card;
}

/**
 * Updates the Active Filters Chips strip
 * @param {string} lang
 */
function updateActiveChips(lang) {
  const container = document.getElementById('catalog-active-chips');
  if (!container) return;

  container.innerHTML = '';
  const hasCategory = catalogState.category && catalogState.category !== 'all';
  const hasSearch = Boolean(catalogState.search);
  const hasBrand = Boolean(catalogState.brand);
  const hasSector = Boolean(catalogState.sector);

  if (!hasCategory && !hasSearch && !hasBrand && !hasSector) {
    container.classList.add('hidden');
    return;
  }

  container.classList.remove('hidden');

  // Category Tag Chip
  if (hasCategory) {
    const catObj = categories.find((c) => c.id === catalogState.category);
    const catName = catObj ? (catObj[`name_${lang}`] || catObj.name_en) : catalogState.category;

    const chip = document.createElement('span');
    chip.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-navy-100 text-navy-800 text-xs font-semibold';
    chip.innerHTML = `
      <span class="text-navy-500">${getTranslation('catalog.activeCategory', lang)}</span>
      <span>${escapeHtml(catName)}</span>
      <button type="button" data-action="remove-cat-chip" class="ms-1 hover:text-red-600 focus:outline-none" aria-label="${getTranslation('catalog.clearFilter', lang)}">
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
      </button>
    `;
    container.appendChild(chip);
  }

  if (hasSector) {
    const chip = document.createElement('span');
    chip.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-navy-100 text-navy-800 text-xs font-semibold';
    const label = document.createElement('span');
    const sec = SECTORS[catalogState.sector];
    label.textContent = sec[lang] || sec.en;
    const btn = document.createElement('button');
    btn.type = 'button'; btn.setAttribute('data-action', 'remove-sector-chip'); btn.className = 'ms-1 hover:text-red-600 focus:outline-none'; btn.textContent = '×';
    chip.append(label, btn);
    container.appendChild(chip);
  }

  if (hasBrand) {
    const chip = document.createElement('span');
    chip.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-navy-100 text-navy-800 text-xs font-semibold';
    const label = document.createElement('span'); label.textContent = catalogState.brand;
    const btn = document.createElement('button');
    btn.type = 'button'; btn.setAttribute('data-action', 'remove-brand-chip'); btn.className = 'ms-1 hover:text-red-600 focus:outline-none'; btn.textContent = '×';
    chip.append(label, btn);
    container.appendChild(chip);
  }

  // Search Tag Chip
  if (hasSearch) {
    const chip = document.createElement('span');
    chip.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold';
    chip.innerHTML = `
      <span class="text-amber-700">${getTranslation('catalog.activeSearch', lang)}</span>
      <span class="truncate max-w-[140px]">"${escapeHtml(catalogState.search)}"</span>
      <button type="button" data-action="remove-search-chip" class="ms-1 hover:text-red-600 focus:outline-none" aria-label="${getTranslation('catalog.clearFilter', lang)}">
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
      </button>
    `;
    container.appendChild(chip);
  }
}

/**
 * Opens the accessible quotation modal for a specific equipment model
 * @param {string} productName
 * @param {string} sku
 * @param {HTMLElement} triggerBtn
 */
export function openQuoteModal(productName, sku, triggerBtn = null) {
  lastTriggerButton = triggerBtn;

  const backdrop = document.getElementById('quote-modal-backdrop');
  const modal = document.getElementById('quote-modal');
  const modalProdName = document.getElementById('quote-modal-product-name');
  const modalProdSku = document.getElementById('quote-modal-product-sku');
  const modalBody = document.getElementById('quote-modal-body');
  const modalSuccess = document.getElementById('quote-modal-success');
  const form = document.getElementById('quote-modal-form');
  const errorMsg = document.getElementById('quote-form-error');

  if (!backdrop || !modal) return;

  if (modalProdName) modalProdName.textContent = productName;
  if (modalProdSku) modalProdSku.textContent = sku;

  // Reset form views
  if (modalBody) modalBody.classList.remove('hidden');
  if (form) form.classList.remove('hidden');
  if (modalSuccess) modalSuccess.classList.add('hidden');
  if (errorMsg) errorMsg.classList.add('hidden');
  if (form) form.reset();

  // Show modal
  document.body.classList.add('overflow-hidden');
  backdrop.classList.remove('opacity-0', 'pointer-events-none');
  backdrop.classList.add('opacity-100', 'pointer-events-auto');
  modal.classList.remove('scale-95');
  modal.classList.add('scale-100');

  // Focus first input
  setTimeout(() => {
    const firstInput = document.getElementById('quote-company-name');
    if (firstInput) firstInput.focus();
  }, 100);
}

/**
 * Closes the quotation modal and returns focus
 */
export function closeQuoteModal() {
  const backdrop = document.getElementById('quote-modal-backdrop');
  const modal = document.getElementById('quote-modal');

  if (!backdrop || !modal) return;

  document.body.classList.remove('overflow-hidden');
  backdrop.classList.remove('opacity-100', 'pointer-events-auto');
  backdrop.classList.add('opacity-0', 'pointer-events-none');
  modal.classList.remove('scale-100');
  modal.classList.add('scale-95');

  if (lastTriggerButton && typeof lastTriggerButton.focus === 'function') {
    lastTriggerButton.focus();
  }
}

/**
 * Builds the list of requested items for the open quotation modal.
 * - Cart checkout ("CART: ...") sends every cart line.
 * - A single product is resolved by SKU so the backend can link it to the catalog.
 * - Generic inquiries (turnkey / contact) are sent as a single descriptive line.
 */
function collectQuoteItems() {
  const skuEl = document.getElementById('quote-modal-product-sku');
  const nameEl = document.getElementById('quote-modal-product-name');
  const skuText = skuEl ? skuEl.textContent.trim() : '';
  const nameText = nameEl ? nameEl.textContent.trim() : '';

  if (skuText.startsWith('CART:')) {
    return getCartItems().map((i) => ({
      id: i.id,
      name: i.name,
      sku: i.sku || '',
      quantity: i.quantity || 1,
    }));
  }

  const product = products.find((p) => p.sku === skuText);
  return [{
    id: product ? product.id : '',
    name: product ? product.name.en : nameText,
    sku: skuText,
    quantity: 1,
  }];
}

/**
 * Validates the quotation form and sends it to the backend (POST /api/quotes/).
 * Shared by the catalog page, the product details page and the standalone pages.
 * @param {Event} e
 */
export async function handleQuoteSubmit(e) {
  e.preventDefault();
  const lang = getActiveLanguage();
  const companyInput = document.getElementById('quote-company-name');
  const emailInput = document.getElementById('quote-contact-email');
  const phoneInput = document.getElementById('quote-contact-phone');
  const qtyInput = document.getElementById('quote-quantity');
  const notesInput = document.getElementById('quote-notes');
  const errorMsg = document.getElementById('quote-form-error');
  const form = document.getElementById('quote-modal-form');
  const modalBody = document.getElementById('quote-modal-body');
  const modalSuccess = document.getElementById('quote-modal-success');
  const submitBtn = form ? form.querySelector('button[type="submit"]') : null;

  const showError = (key) => {
    if (!errorMsg) return;
    errorMsg.textContent = getTranslation(key, lang);
    errorMsg.classList.remove('hidden');
  };

  const companyVal = companyInput ? companyInput.value.trim() : '';
  const emailVal = emailInput ? emailInput.value.trim() : '';

  if (!companyVal || !emailVal || !emailVal.includes('@')) {
    showError('catalog.validationError');
    return;
  }

  if (errorMsg) errorMsg.classList.add('hidden');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.classList.add('opacity-60', 'cursor-wait');
  }

  const items = collectQuoteItems();
  const isCartQuote = items.length > 0 && (document.getElementById('quote-modal-product-sku')?.textContent || '').trim().startsWith('CART:');

  try {
    await submitQuote({
      company: companyVal,
      email: emailVal,
      phone: phoneInput ? phoneInput.value.trim() : '',
      quantity: qtyInput ? qtyInput.value : '',
      notes: notesInput ? notesInput.value.trim() : '',
      language: lang,
      items,
    });
  } catch (err) {
    showError(err && err.status === 429 ? 'catalog.rateLimitError' : 'catalog.submitError');
    return;
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.classList.remove('opacity-60', 'cursor-wait');
    }
  }

  // The request is saved: empty the quotation cart when it was a cart checkout
  if (isCartQuote) {
    saveCartItems([]);
    updateCartBadge();
    renderCartDrawerContent();
  }

  // Switch to success confirmation state
  if (form) form.classList.add('hidden');
  if (modalBody) modalBody.classList.add('hidden');
  if (modalSuccess) modalSuccess.classList.remove('hidden');

  // Focus close button inside success state
  setTimeout(() => {
    const successClose = document.getElementById('quote-modal-success-close');
    if (successClose) successClose.focus();
  }, 50);
}

/**
 * Builds the category chips from the live categories (admin panel), with product counts.
 * Categories that have no products yet are hidden from visitors.
 */
function renderCategoryChips(lang) {
  // The bar already exists in products.html (with hard-coded chips); we replace its content.
  const bar = document.querySelector('[aria-label="Equipment Category Selector"]');
  if (!bar) return;
  const base = 'inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs sm:text-sm font-semibold border transition-all duration-150 shrink-0 focus-visible:ring-2 focus-visible:ring-amber-500';
  const items = [{ id: 'all', label: getTranslation('catalog.filterAll', lang), count: products.length }];
  categories.forEach((cat) => {
    if (cat.id === 'all') return;
    const count = products.filter((p) => p.category === cat.id).length;
    if (count > 0) items.push({ id: cat.id, label: cat[`name_${lang}`] || cat.name_en, count, logo: cat.logo || '' });
  });
  bar.textContent = '';
  items.forEach((it) => {
    const active = it.id === catalogState.category;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('data-category-filter', it.id);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    let label;
    if (it.logo) {
      // Logo instead of words: the name stays available as tooltip / screen-reader text.
      btn.title = it.label;
      btn.setAttribute('aria-label', it.label);
      btn.className = `${base} bg-white ${active ? 'border-amber-500' : 'border-navy-200 hover:border-navy-400 hover:bg-navy-50/60'}`;
      btn.style.boxShadow = active ? '0 0 0 2px rgba(245, 158, 11, 0.55)' : '';
      label = document.createElement('img');
      label.src = it.logo;
      label.alt = it.label;
      label.className = 'h-7 w-auto object-contain';
      label.style.maxWidth = '140px';
    } else {
      btn.className = `${base} ${active ? 'bg-navy-900 text-white border-navy-900 shadow-sm' : 'bg-white text-navy-700 border-navy-200 hover:border-navy-400 hover:bg-navy-50/60'}`;
      label = document.createElement('span');
      label.textContent = it.label;
    }
    const badge = document.createElement('span');
    badge.className = `px-1.5 py-0.5 rounded text-[11px] font-mono ${active && !it.logo ? 'bg-navy-800 text-amber-400' : 'bg-navy-100 text-navy-700'}`;
    badge.textContent = String(it.count);
    btn.append(label, badge);
    bar.appendChild(btn);
  });
}

const PAGE_SIZE = 24;
const UI = {
  en: { allCats: 'All categories', allBrands: 'All brands', phCat: 'Search categories...', phBrand: 'Search brands...', none: 'No results', feat: 'Featured Products', cat: 'By Category', brand: 'By Brand', all: 'Show all', less: 'Show less', prev: 'Previous', next: 'Next' },
  ar: { allCats: 'كل الأقسام', allBrands: 'كل البراندات', phCat: 'ابحث في الأقسام...', phBrand: 'ابحث في البراندات...', none: 'لا توجد نتائج', feat: 'منتجات مميزة', cat: 'حسب القسم', brand: 'حسب البراند', all: 'عرض الكل', less: 'عرض أقل', prev: 'السابق', next: 'التالي' },
};
let lastFilterKey = null;
let browseTab = 'category';
let browseQuery = '';
let browseExpanded = false;

/** Tiles (picture + name + count) to pick a category or a brand; the visitor chooses one of the two tabs. */
function renderBrowse(lang) {
  const tabs = document.getElementById('browse-tabs');
  const box = document.getElementById('browse-tiles');
  const wrap = document.getElementById('browse-tiles-wrap');
  const toggle = document.getElementById('browse-toggle');
  if (!tabs || !box) return;
  const ui = UI[lang] || UI.en;

  const hasBrands = products.some((p) => normBrand(p.brand));
  if (!hasBrands) browseTab = 'category';
  tabs.textContent = '';
  [['category', ui.cat], ['brand', ui.brand]].forEach(([id, label]) => {
    if (id === 'brand' && !hasBrands) return;
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('data-browse-tab', id); b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', browseTab === id ? 'true' : 'false');
    b.textContent = label;
    b.className = 'px-4 py-2 rounded-md text-sm font-bold border transition-colors ' + (browseTab === id ? 'bg-navy-900 text-white border-navy-900' : 'bg-white text-navy-700 border-navy-200 hover:bg-navy-50');
    tabs.appendChild(b);
  });

  const firstImage = (list) => { const p = list.find((x) => x.image); return p ? p.image : ''; };
  const tiles = [];
  if (browseTab === 'category') {
    tiles.push({ kind: 'category', id: 'all', label: getTranslation('catalog.filterAll', lang), count: products.length, img: '', active: catalogState.category === 'all' && !catalogState.brand });
    categories.forEach((cat) => {
      if (cat.id === 'all') return;
      const list = products.filter((p) => p.category === cat.id);
      if (!list.length) return;
      tiles.push({ kind: 'category', id: cat.id, label: cat[`name_${lang}`] || cat.name_en, alt: `${cat.name_en} ${cat.name_ar}`, count: list.length, img: cat.logo || firstImage(list), active: catalogState.category === cat.id && !catalogState.brand });
    });
  } else {
    const map = new Map();
    products.forEach((p) => {
      const key = normBrand(p.brand);
      if (!key) return;
      const e = map.get(key) || { name: String(p.brand).trim(), list: [] };
      e.list.push(p); map.set(key, e);
    });
    [...map.entries()].sort((x, y) => x[1].name.localeCompare(y[1].name)).forEach(([key, e]) => {
      tiles.push({ kind: 'brand', id: e.name, label: e.name, count: e.list.length,
        img: BRAND_LOGOS[key] ? `assets/images/brands/brand-${BRAND_LOGOS[key]}.png` : firstImage(e.list),
        active: normBrand(catalogState.brand) === key });
    });
  }

  // The search box above the tiles looks only inside the selected tab (categories or brands).
  const searchBox = document.getElementById('browse-search');
  if (searchBox) {
    searchBox.placeholder = browseTab === 'brand' ? ui.phBrand : ui.phCat;
    if (searchBox.value !== browseQuery) searchBox.value = browseQuery;
  }
  const q = browseQuery.trim().toLowerCase();
  if (q) {
    const qn = normBrand(q);
    for (let i = tiles.length - 1; i >= 0; i--) {
      const hay = `${tiles[i].label} ${tiles[i].alt || ''}`.toLowerCase();
      const ok = tiles[i].id !== 'all' && (hay.includes(q) || (qn && normBrand(hay).includes(qn)));
      if (!ok) tiles.splice(i, 1);
    }
  }

  box.textContent = '';
  if (q && tiles.length === 0) {
    const none = document.createElement('p');
    none.textContent = ui.none;
    none.style.cssText = 'grid-column:1/-1;text-align:center;color:#64748b;font-size:14px;padding:12px';
    box.appendChild(none);
  }
  tiles.forEach((t) => {
    const el = document.createElement(t.kind === 'brand' ? 'a' : 'button');
    if (t.kind === 'brand') { el.href = '#catalog-section'; el.setAttribute('data-brand-filter', t.id); }
    else { el.type = 'button'; el.setAttribute('data-category-filter', t.id); }
    el.title = t.label;
    el.className = 'group relative bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-amber-500/80 transition-all flex flex-col items-center justify-start cursor-pointer text-center';
    el.style.cssText = 'padding:8px 6px 8px;' + (t.active ? 'box-shadow:0 0 0 2px rgba(245,158,11,.8);border-color:#f59e0b;' : '');
    const imgBox = document.createElement('div');
    imgBox.style.cssText = 'width:100%;height:72px;display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:8px;background:#f8fafc';
    if (t.img) {
      const img = document.createElement('img');
      setProductImage(img, t.img, () => { imgBox.textContent = ''; }); img.alt = t.label; img.loading = 'lazy';
      img.style.cssText = 'max-width:100%;max-height:100%;object-fit:contain';
      imgBox.appendChild(img);
    } else {
      imgBox.textContent = '▦'; imgBox.style.color = '#94a3b8'; imgBox.style.fontSize = '28px';
    }
    const name = document.createElement('span');
    name.textContent = t.label;
    name.style.cssText = 'margin-top:6px;font-size:12.5px;font-weight:700;line-height:1.25;color:#0f172a;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden';
    const cnt = document.createElement('span');
    cnt.textContent = String(t.count);
    cnt.style.cssText = 'margin-top:2px;font-size:11px;color:#64748b;font-family:monospace';
    el.append(imgBox, name, cnt);
    box.appendChild(el);
  });

  // Show only ~2 rows of tiles; the rest opens with "Show all".
  const expanded = browseExpanded || Boolean(q);
  wrap.style.maxHeight = expanded ? 'none' : '300px';
  if (toggle) {
    const overflow = !q && box.scrollHeight > 305;
    toggle.style.display = (overflow || (browseExpanded && !q)) ? '' : 'none';
    toggle.textContent = browseExpanded ? ui.less : ui.all;
  }
}

/** "Featured products" block at the top: products ticked "Is featured" in the admin (max 12, hidden while filtering). */
function renderFeatured(lang) {
  const sec = document.getElementById('featured-section');
  const grid = document.getElementById('featured-grid');
  if (!sec || !grid) return;
  const filtering = catalogState.category !== 'all' || catalogState.brand || catalogState.search || catalogState.page > 1;
  const list = products.filter((p) => p.isFeatured).slice(0, 12);
  if (filtering || list.length === 0) { sec.style.display = 'none'; return; }
  sec.style.display = '';
  const title = document.getElementById('featured-title');
  if (title) title.textContent = (UI[lang] || UI.en).feat;
  grid.textContent = '';
  const frag = document.createDocumentFragment();
  list.forEach((p) => frag.appendChild(createProductCard(p, lang)));
  grid.appendChild(frag);
}

/** Two drop-downs in the toolbar so a visitor can combine a category AND a brand. */
function renderFilterSelects(lang) {
  const catSel = document.getElementById('catalog-category-select');
  const brandSel = document.getElementById('catalog-brand-select');
  if (!catSel || !brandSel) return;
  const ui = UI[lang] || UI.en;

  catSel.textContent = '';
  const addOpt = (sel, value, label) => { const o = document.createElement('option'); o.value = value; o.textContent = label; sel.appendChild(o); };
  addOpt(catSel, 'all', ui.allCats);
  categories.forEach((cat) => {
    if (cat.id === 'all') return;
    const n = products.filter((p) => p.category === cat.id).length;
    if (n > 0) addOpt(catSel, cat.id, `${cat[`name_${lang}`] || cat.name_en} (${n})`);
  });
  catSel.value = catalogState.category;
  if (catSel.value !== catalogState.category) catSel.value = 'all';

  // brands that exist inside the chosen category
  const inCat = products.filter((p) => catalogState.category === 'all' || p.category === catalogState.category);
  const brands = new Map();
  inCat.forEach((p) => {
    const k = normBrand(p.brand);
    if (!k) return;
    const e = brands.get(k) || { name: String(p.brand).trim(), n: 0 };
    e.n += 1; brands.set(k, e);
  });
  brandSel.textContent = '';
  addOpt(brandSel, '', ui.allBrands);
  [...brands.values()].sort((a, b) => a.name.localeCompare(b.name)).forEach((e) => addOpt(brandSel, e.name, `${e.name} (${e.n})`));
  const cur = [...brands.values()].find((e) => normBrand(e.name) === normBrand(catalogState.brand));
  brandSel.value = cur ? cur.name : '';
  brandSel.style.display = brands.size ? '' : 'none';
}

/** Page numbers under the grid (1 2 3 ... N). */
function renderPagination(totalPages, lang) {
  const nav = document.getElementById('catalog-pagination');
  if (!nav) return;
  nav.textContent = '';
  if (totalPages <= 1) return;
  const ui = UI[lang] || UI.en;
  const mk = (label, page, { active = false, disabled = false } = {}) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    if (!disabled && page) b.setAttribute('data-page', String(page));
    b.disabled = disabled;
    b.className = 'min-w-[2.25rem] px-3 py-1.5 rounded-md text-sm font-semibold border transition-colors ' +
      (active ? 'bg-navy-900 text-white border-navy-900' : disabled ? 'bg-white text-navy-300 border-navy-100' : 'bg-white text-navy-700 border-navy-200 hover:bg-navy-50');
    if (active) b.setAttribute('aria-current', 'page');
    return b;
  };
  const cur = catalogState.page;
  nav.appendChild(mk(ui.prev, cur - 1, { disabled: cur <= 1 }));
  const pages = new Set([1, totalPages, cur - 1, cur, cur + 1]);
  let last = 0;
  [...pages].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b).forEach((n) => {
    if (n - last > 1) { const d = document.createElement('span'); d.textContent = '…'; d.className = 'px-1 text-navy-400'; nav.appendChild(d); }
    nav.appendChild(mk(String(n), n, { active: n === cur }));
    last = n;
  });
  nav.appendChild(mk(ui.next, cur + 1, { disabled: cur >= totalPages }));
}

/**
 * Renders the product grid, result counts, and empty state
 */
export function renderCatalog() {
  const lang = getActiveLanguage();
  const gridContainer = document.getElementById('catalog-grid');
  const emptyState = document.getElementById('catalog-empty-state');
  const resultsCounter = document.getElementById('catalog-results-count');
  const searchInput = document.getElementById('catalog-search-input');
  const sortSelect = document.getElementById('catalog-sort-select');

  if (!gridContainer) return;

  // Sync input and sort values with state
  if (searchInput && searchInput.value !== catalogState.search) {
    searchInput.value = catalogState.search;
  }
  if (sortSelect && sortSelect.value !== catalogState.sort) {
    sortSelect.value = catalogState.sort;
  }

  renderCategoryChips(lang);
  renderBrowse(lang);
  renderFilterSelects(lang);
  renderFeatured(lang);

  // Update Category Buttons active state
  const categoryButtons = document.querySelectorAll('[data-category-filter]');
  categoryButtons.forEach((btn) => {
    const catId = btn.getAttribute('data-category-filter');
    if (btn.closest('#browse-section')) return;   // the browse tiles style their own selected state
    if (btn.querySelector('img')) {
      // Logo chip: keep a white background so the logo stays visible, mark the active one with a ring.
      const on = catId === catalogState.category;
      btn.classList.toggle('border-amber-500', on);
      btn.classList.toggle('border-navy-200', !on);
      btn.style.boxShadow = on ? '0 0 0 2px rgba(245, 158, 11, 0.55)' : '';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      return;
    }
    if (catId === catalogState.category) {
      btn.classList.add('bg-navy-900', 'text-white', 'border-navy-900', 'shadow-sm');
      btn.classList.remove('bg-white', 'text-navy-700', 'border-navy-200');
      btn.setAttribute('aria-pressed', 'true');
    } else {
      btn.classList.remove('bg-navy-900', 'text-white', 'border-navy-900', 'shadow-sm');
      btn.classList.add('bg-white', 'text-navy-700', 'border-navy-200');
      btn.setAttribute('aria-pressed', 'false');
    }
  });

  const filtered = getFilteredProducts(lang);

  // Back to page 1 whenever the filter / search / sort changes
  const filterKey = [catalogState.category, catalogState.brand, catalogState.sector, catalogState.search, catalogState.sort].join('|');
  if (lastFilterKey !== null && filterKey !== lastFilterKey) catalogState.page = 1;
  lastFilterKey = filterKey;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (catalogState.page > totalPages) catalogState.page = totalPages;
  const pageItems = filtered.slice((catalogState.page - 1) * PAGE_SIZE, catalogState.page * PAGE_SIZE);

  // Update Result Count String
  if (resultsCounter) {
    const countTemplate = getTranslation('catalog.resultsCount', lang);
    resultsCounter.textContent = countTemplate
      .replace('{count}', String(filtered.length))
      .replace('{total}', String(products.length));
  }

  // Update Active Filter Tags Strip
  updateActiveChips(lang);

  // Clear existing cards
  gridContainer.innerHTML = '';

  if (filtered.length === 0) {
    // Show empty state
    if (emptyState) emptyState.classList.remove('hidden');
    gridContainer.classList.add('hidden');
  } else {
    // Show grid
    if (emptyState) emptyState.classList.add('hidden');
    gridContainer.classList.remove('hidden');

    const fragment = document.createDocumentFragment();
    pageItems.forEach((p) => {
      const card = createProductCard(p, lang);
      fragment.appendChild(card);
    });
    gridContainer.appendChild(fragment);
  }

  renderPagination(totalPages, lang);

  // Synchronize state to URL query parameters
  syncUrlParameters();
}

/**
 * Resets all catalog filters to default
 */
export function resetFilters() {
  catalogState.category = 'all';
  catalogState.brand = '';
  catalogState.sector = '';
  catalogState.page = 1;
  catalogState.search = '';
  catalogState.sort = 'featured';

  const searchInput = document.getElementById('catalog-search-input');
  if (searchInput) searchInput.value = '';

  const sortSelect = document.getElementById('catalog-sort-select');
  if (sortSelect) sortSelect.value = 'featured';

  renderCatalog();
}

let isCatalogInitialized = false;

/**
 * Initializes catalog interactivity, listeners, and URL parameters
 */
export function initCatalog() {
  const catalogGrid = document.getElementById('catalog-grid');
  if (!catalogGrid) return; // Not on products page

  if (isCatalogInitialized) {
    renderCatalog();
    return;
  }
  isCatalogInitialized = true;

  // 1. Read initial state from URL
  parseUrlParameters();

  // 2. Hydrate Quotation Cart Badge
  updateCartBadge();

  // 2. Global click delegator
  const browseSearch = document.getElementById('browse-search');
  if (browseSearch) {
    browseSearch.addEventListener('input', () => {
      browseQuery = browseSearch.value;
      renderBrowse(getActiveLanguage());
    });
    browseSearch.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const first = document.querySelector('#browse-tiles [data-category-filter], #browse-tiles [data-brand-filter]');
      if (first) first.click();            // Enter opens the first match
    });
  }

  document.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('[data-browse-tab]');
    if (tabBtn) {
      e.preventDefault();
      browseTab = tabBtn.getAttribute('data-browse-tab');
      browseExpanded = false;
      browseQuery = '';
      renderBrowse(getActiveLanguage());
      return;
    }
    if (e.target.closest('#browse-toggle')) {
      e.preventDefault();
      browseExpanded = !browseExpanded;
      renderBrowse(getActiveLanguage());
      return;
    }
    const pageBtn = e.target.closest('[data-page]');
    if (pageBtn) {
      e.preventDefault();
      catalogState.page = parseInt(pageBtn.getAttribute('data-page'), 10) || 1;
      renderCatalog();
      const sec = document.getElementById('catalog-section');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    // Category filter button click
    const catBtn = e.target.closest('[data-category-filter]');
    if (catBtn) {
      e.preventDefault();
      const targetCategory = catBtn.getAttribute('data-category-filter');
      if (targetCategory && (targetCategory !== catalogState.category || catalogState.brand)) {
        catalogState.category = targetCategory;
        catalogState.brand = '';          // picking a category starts a fresh browse
        catalogState.sector = '';
        renderCatalog();
      }
      if (catBtn.closest('#browse-section')) {   // clicked a card at the bottom: take the visitor to the products
        const sec = document.getElementById('catalog-section');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }

    // Category link click (e.g. from footer categories)
    const catLink = e.target.closest('a[href*="category="]');
    if (catLink && document.getElementById('catalog-grid')) {
      const url = new URL(catLink.href, window.location.origin);
      const catParam = url.searchParams.get('category');
      if (catParam) {
        e.preventDefault();
        catalogState.category = categories.some((cat) => cat.id === catParam) ? catParam : 'all';
        renderCatalog();
        const catalogSec = document.getElementById('catalog-section');
        if (catalogSec) {
          catalogSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        window.history.pushState(null, '', `products.html?category=${catParam}#catalog-section`);
        return;
      }
    }

    // In-page hash link smooth scrolling (e.g. #brands-section, #about, #contact, #catalog-section)
    const hashLink = e.target.closest('a[href*="#"]');
    if (hashLink && !e.target.closest('[data-brand-filter], [data-sector-target]') && (window.location.pathname.endsWith('products.html') || window.location.pathname.endsWith('/') || !window.location.pathname.includes('product-details'))) {
      const href = hashLink.getAttribute('href');
      if (href && href.includes('#')) {
        const hash = href.split('#')[1];
        if (hash) {
          const targetEl = document.getElementById(hash);
          if (targetEl) {
            e.preventDefault();
            targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            window.history.pushState(null, '', `#${hash}`);
            return;
          }
        }
      }
    }

    // Home link smooth scroll to top if already on products.html
    const homeLink = e.target.closest('a[href="products.html"]');
    if (homeLink && (window.location.pathname.endsWith('products.html') || window.location.pathname.endsWith('/'))) {
      const href = homeLink.getAttribute('href');
      if (href === 'products.html') {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        window.history.pushState(null, '', 'products.html');
        return;
      }
    }

    // Sector Card click from Main Sectors section
    const sectorBtn = e.target.closest('[data-sector-target]');
    if (sectorBtn) {
      e.preventDefault();
      const target = sectorBtn.getAttribute('data-sector-target');
      if (target) {
        // The card opens the products of its sector (see js/data/sectors.js)
        catalogState.sector = Object.prototype.hasOwnProperty.call(SECTORS, target) ? target : '';
        catalogState.category = 'all';
        catalogState.brand = '';
        catalogState.search = '';
        const si = document.getElementById('catalog-search-input');
        if (si) si.value = '';
        renderCatalog();
        const catalogSec = document.getElementById('catalog-section');
        if (catalogSec) {
          catalogSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
      return;
    }

    // Brand Card click from Search by Brand section
    const brandBtn = e.target.closest('[data-brand-filter]');
    if (brandBtn) {
      e.preventDefault();
      const brand = brandBtn.getAttribute('data-brand-filter');
      if (brand) {
        const known = products.some((p) => normBrand(p.brand) === normBrand(brand));
        catalogState.brand = known ? brand : '';
        catalogState.search = known ? '' : brand;   // logos that match no product brand fall back to a text search
        catalogState.category = 'all';
        catalogState.sector = '';
        const searchInput = document.getElementById('catalog-search-input');
        if (searchInput) {
          searchInput.value = catalogState.search;
        }
        renderCatalog();
        const catalogSec = document.getElementById('catalog-section');
        if (catalogSec) {
          catalogSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
      return;
    }

    // Reset filters trigger
    const resetBtn = e.target.closest('[data-action="reset-filters"]');
    if (resetBtn) {
      e.preventDefault();
      resetFilters();
      return;
    }

    // Remove active category chip
    const removeCatBtn = e.target.closest('[data-action="remove-cat-chip"]');
    if (removeCatBtn) {
      e.preventDefault();
      catalogState.category = 'all';
      renderCatalog();
      return;
    }

    if (e.target.closest('[data-action="remove-sector-chip"]')) {
      e.preventDefault();
      catalogState.sector = '';
      renderCatalog();
      return;
    }

    const removeBrandBtn = e.target.closest('[data-action="remove-brand-chip"]');
    if (removeBrandBtn) {
      e.preventDefault();
      catalogState.brand = '';
      renderCatalog();
      return;
    }

    // Remove active search chip
    const removeSearchBtn = e.target.closest('[data-action="remove-search-chip"]');
    if (removeSearchBtn) {
      e.preventDefault();
      catalogState.search = '';
      const searchInput = document.getElementById('catalog-search-input');
      if (searchInput) searchInput.value = '';
      renderCatalog();
      return;
    }

    // Add to Cart Action
    const addToCartBtn = e.target.closest('[data-action="add-to-cart"]');
    if (addToCartBtn) {
      e.preventDefault();
      const id = addToCartBtn.getAttribute('data-product-id');
      const name = addToCartBtn.getAttribute('data-product-name');
      const sku = addToCartBtn.getAttribute('data-product-sku');
      handleAddToCart(id, name, sku, addToCartBtn);
      return;
    }

    // Open Cart Drawer from Header
    const openCartBtn = e.target.closest('[data-action="open-cart-modal"]');
    if (openCartBtn) {
      e.preventDefault();
      openCartDrawer(openCartBtn);
      return;
    }

    // Open Quote Modal
    const openQuoteBtn = e.target.closest('[data-action="open-quote-modal"]');
    if (openQuoteBtn) {
      e.preventDefault();
      const name = openQuoteBtn.getAttribute('data-product-name');
      const sku = openQuoteBtn.getAttribute('data-product-sku');
      openQuoteModal(name, sku, openQuoteBtn);
      return;
    }

    // Close Quote Modal buttons
    if (
      e.target.closest('#quote-modal-close') ||
      e.target.closest('#quote-modal-success-close') ||
      e.target.closest('#quote-modal-cancel-btn') ||
      e.target.id === 'quote-modal-backdrop'
    ) {
      e.preventDefault();
      closeQuoteModal();
      return;
    }
  });

  // 3. Search input listener with debounce
  const searchInput = document.getElementById('catalog-search-input');
  const clearSearchBtn = document.getElementById('catalog-clear-search');
  let searchDebounceTimer = null;

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(() => {
        catalogState.search = e.target.value.trim();
        renderCatalog();
      }, 200);
    });

    // Keyboard shortcut: '/' focuses search input
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && document.activeElement !== searchInput && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        e.preventDefault();
        searchInput.focus();
      }
    });
  }

  if (clearSearchBtn && searchInput) {
    clearSearchBtn.addEventListener('click', () => {
      searchInput.value = '';
      catalogState.search = '';
      renderCatalog();
      searchInput.focus();
    });
  }

  // 3b. Category + brand drop-downs (combinable)
  const catSelect = document.getElementById('catalog-category-select');
  if (catSelect) {
    catSelect.addEventListener('change', (e) => {
      catalogState.category = e.target.value;
      catalogState.sector = '';
      renderCatalog();
    });
  }
  const brandSelect = document.getElementById('catalog-brand-select');
  if (brandSelect) {
    brandSelect.addEventListener('change', (e) => {
      catalogState.brand = e.target.value;
      catalogState.sector = '';
      renderCatalog();
    });
  }

  // 4. Sort select listener
  const sortSelect = document.getElementById('catalog-sort-select');
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      catalogState.sort = e.target.value;
      renderCatalog();
    });
  }

  // 5. Modal Keyboard Dismiss (Escape)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const backdrop = document.getElementById('quote-modal-backdrop');
      if (backdrop && !backdrop.classList.contains('pointer-events-none')) {
        closeQuoteModal();
      }
    }
  });

  // 6. Modal Form Submit
  const quoteForm = document.getElementById('quote-modal-form');
  if (quoteForm) {
    quoteForm.addEventListener('submit', handleQuoteSubmit);
  }

  // 7. Listen to language changes dispatched by i18n module
  document.addEventListener('comil:langchange', () => {
    renderCatalog();
    renderCartDrawerContent();
  });

  // 8. Initialize Cart Drawer
  initCartDrawer();

  // 9. Initial render
  renderCatalog();
}
