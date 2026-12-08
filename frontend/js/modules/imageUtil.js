const PRODUCT_DIR = 'assets/images/products/';

/** Small copy (assets/images/products/thumbs/<name>.jpg) of a catalogue picture; null when there is none to derive. */
export function thumbOf(path) {
  if (typeof path !== 'string' || !path.startsWith(PRODUCT_DIR) || path.startsWith(PRODUCT_DIR + 'thumbs/')) return null;
  const file = path.slice(PRODUCT_DIR.length);
  if (file.includes('/')) return null;
  return `${PRODUCT_DIR}thumbs/${file.replace(/\.[^.]+$/, '')}.jpg`;
}

/** Sets img.src to the small copy first and falls back to the original picture if the small one does not exist. */
export function setProductImage(img, path, onFail) {
  const thumb = thumbOf(path);
  img.decoding = 'async';
  const fail = () => { img.onerror = null; if (onFail) onFail(); };
  if (!thumb) { img.onerror = fail; img.src = path; return; }
  img.onerror = () => { img.onerror = fail; img.src = path; };
  img.src = thumb;
}
