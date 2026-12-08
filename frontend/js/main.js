
/**
 * Comil Group - Main Client Entry Point
 */

import { initLayout } from './modules/layout.js';
import { initI18n } from './modules/i18n.js';
import { initNavigation } from './modules/navigation.js';
import { initCatalog } from './modules/catalog.js';

// Portfolio fallback for missing private company images.
const IMAGE_FALLBACK = new URL('../assets/demo-images/image-placeholder.svg', import.meta.url).href;

document.addEventListener('error', (event) => {
  const img = event.target;

  if (!(img instanceof HTMLImageElement)) return;

  const failedSrc = img.currentSrc || img.src;

  if (failedSrc.includes('/assets/images/products/thumbs/')) return;
  if (!failedSrc.includes('/assets/images/')) return;
  if (img.dataset.fallbackApplied) return;

  event.stopImmediatePropagation();
  img.dataset.fallbackApplied = 'true';
  img.src = IMAGE_FALLBACK;
}, true);

// Initialize shared site components.
initLayout();
initI18n();
initNavigation();
initCatalog();
