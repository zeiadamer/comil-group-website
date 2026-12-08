/** Company contact details used by the WhatsApp buttons (country code, no + or spaces). */
export const WHATSAPP_NUMBER = 'YOUR_WHATSAPP_NUMBER';

export function whatsappLink(text) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

/** Public, shareable address of a product (server-rendered page that Google / WhatsApp can read). */
export function productShareUrl(id) {
  return `${window.location.origin}/p/${encodeURIComponent(id)}/`;
}
