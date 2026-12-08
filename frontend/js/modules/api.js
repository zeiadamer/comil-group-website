/**
 * Comil Group - Backend API client
 * Thin wrapper around fetch() for the Django JSON endpoints.
 */

export const API_BASE = '/api';

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function postJson(path, payload) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    // Network failure, or the page is not served by the backend (e.g. file://)
    throw new ApiError('network', 0);
  }

  let data = null;
  try {
    data = await response.json();
  } catch (err) {
    /* non-JSON response */
  }

  if (!response.ok || !data || data.ok === false) {
    throw new ApiError((data && data.error) || 'request-failed', response.status);
  }
  return data;
}

/** Sends a quotation request (RFQ). Resolves with { ok, reference }. */
export function submitQuote(payload) {
  return postJson('/quotes/', payload);
}

/** Sends a general contact message. */
export function submitContact(payload) {
  return postJson('/contact/', payload);
}
