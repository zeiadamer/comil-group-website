/**
 * Comil Group - Standalone Quotation Modal Controller
 * The catalog and product-details pages wire the quotation modal themselves.
 * This binds the same behavior on every other page that embeds the modal
 * (about, brands, contact) so "Request a Quote" buttons work there too.
 */

import { openQuoteModal, closeQuoteModal, handleQuoteSubmit } from './catalog.js';

let bound = false;

export function initStandaloneQuoteModal() {
  if (bound) return;
  if (document.getElementById('catalog-grid') || document.getElementById('product-details-content')) return;
  if (!document.getElementById('quote-modal')) return;
  bound = true;

  document.addEventListener('click', (e) => {
    const openBtn = e.target.closest('[data-action="open-quote-modal"]');
    if (openBtn) {
      e.preventDefault();
      openQuoteModal(
        openBtn.getAttribute('data-product-name') || 'General Inquiry',
        openBtn.getAttribute('data-product-sku') || 'COMIL-INQUIRY',
        openBtn
      );
      return;
    }

    if (
      e.target.closest('#quote-modal-close') ||
      e.target.closest('#quote-modal-success-close') ||
      e.target.closest('#quote-modal-cancel-btn') ||
      e.target.id === 'quote-modal-backdrop'
    ) {
      e.preventDefault();
      closeQuoteModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const backdrop = document.getElementById('quote-modal-backdrop');
    if (backdrop && !backdrop.classList.contains('pointer-events-none')) closeQuoteModal();
  });

  const form = document.getElementById('quote-modal-form');
  if (form) form.addEventListener('submit', handleQuoteSubmit);
}
