/**
 * DOM Query Utilities
 */

/**
 * Wrapper for querySelector
 * @param {string} selector - CSS selector string
 * @returns {Element|null} - First matching element or null
 */
export function qs(selector) {
  return document.querySelector(selector);
}

/**
 * Wrapper for querySelectorAll
 * @param {string} selector - CSS selector string
 * @returns {NodeList} - Collection of matching elements
 */
export function qsa(selector) {
  return document.querySelectorAll(selector);
}

/**
 * Wrapper for getElementById
 * @param {string} id - Element ID
 * @returns {Element|null} - Element with given ID or null
 */
export function qsId(id) {
  return document.getElementById(id);
}

/**
 * Debounce function to delay execution
 * @param {Function} func - Function to debounce
 * @param {number} delay - Delay in milliseconds
 * @returns {Function} - Debounced function
 */
export function debounce(func, delay) {
  let timeoutId;
  return function (...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      func.apply(this, args);
    }, delay);
  };
}

/**
 * Format price as EUR currency in French locale
 * @param {number} price - Price value
 * @returns {string} - Formatted price string
 */
export function formatPrice(price) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
  }).format(price);
}

/**
 * Check if user prefers reduced motion
 * @returns {boolean} - True if prefers-reduced-motion is set
 */
export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Safe JSON parsing with error handling
 * @param {string} str - JSON string to parse
 * @returns {any|null} - Parsed object or null on error
 */
export function parseJSON(str) {
  try {
    return JSON.parse(str);
  } catch (error) {
    console.error('JSON parse error:', error);
    return null;
  }
}
