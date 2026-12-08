/**
 * Comil Group - Contact Page Form Controller
 * Validates the contact form and sends it to POST /api/contact/.
 */

import { submitContact } from './api.js';
import { getActiveLanguage, getTranslation } from './i18n.js';

export function initContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const errorBox = document.getElementById('contact-form-error');
  const successBox = document.getElementById('contact-form-success');
  const submitBtn = form.querySelector('button[type="submit"]');
  const field = (name) => form.elements[name];

  const showError = (key) => {
    errorBox.textContent = getTranslation(key, getActiveLanguage());
    errorBox.classList.remove('hidden');
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.classList.add('hidden');

    const name = field('name').value.trim();
    const email = field('email').value.trim();
    const message = field('message').value.trim();

    if (!name || !email.includes('@') || !message) {
      showError('contactPage.validationError');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.classList.add('opacity-60', 'cursor-wait');

    try {
      await submitContact({
        name,
        email,
        company: field('company').value.trim(),
        phone: field('phone').value.trim(),
        subject: field('subject').value.trim(),
        message,
        website: field('website').value, // honeypot
        language: getActiveLanguage(),
      });
    } catch (err) {
      showError(err && err.status === 429 ? 'catalog.rateLimitError' : 'contactPage.submitError');
      return;
    } finally {
      submitBtn.disabled = false;
      submitBtn.classList.remove('opacity-60', 'cursor-wait');
    }

    form.reset();
    form.classList.add('hidden');
    successBox.classList.remove('hidden');
    successBox.focus();
  });
}
