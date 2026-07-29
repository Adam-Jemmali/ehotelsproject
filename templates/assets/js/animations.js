/**
 * Animation Utilities
 * Handles page transitions, parallax, and animation preferences
 */

import { prefersReducedMotion } from './utils.js';

/**
 * Fade out an element
 * @param {Element} element - Element to fade out
 * @param {number} duration - Duration in milliseconds (default: 200)
 * @returns {Promise<void>}
 */
export function fadeOut(element, duration = 200) {
  return new Promise((resolve) => {
    if (prefersReducedMotion()) {
      element.style.opacity = '0';
      element.style.display = 'none';
      resolve();
      return;
    }

    element.style.transition = `opacity ${duration}ms ease-out`;
    element.style.opacity = '0';

    setTimeout(() => {
      element.style.display = 'none';
      resolve();
    }, duration);
  });
}

/**
 * Fade in an element
 * @param {Element} element - Element to fade in
 * @param {number} duration - Duration in milliseconds (default: 300)
 * @returns {Promise<void>}
 */
export function fadeIn(element, duration = 300) {
  return new Promise((resolve) => {
    if (prefersReducedMotion()) {
      element.style.opacity = '1';
      element.style.display = 'block';
      resolve();
      return;
    }

    element.style.opacity = '0';
    element.style.display = 'block';
    element.style.transition = `opacity ${duration}ms ease-in`;

    // Trigger reflow to ensure the transition starts
    setTimeout(() => {
      element.style.opacity = '1';
    }, 10);

    setTimeout(() => {
      resolve();
    }, duration);
  });
}

/**
 * Apply parallax effect to hero background
 * Hero background moves at 50% of scroll speed
 * @param {Element} heroElement - The hero section element
 */
export function initParallax(heroElement) {
  if (!heroElement || prefersReducedMotion()) {
    return;
  }

  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    const offset = scrollY * 0.5;
    heroElement.style.backgroundPosition = `center ${offset}px`;
  });
}

/**
 * Initialize view transitions with fade effect
 * @param {Element} viewContainer - Container for the view
 * @returns {Object} - Object with methods for controlling transitions
 */
export function initViewTransition(viewContainer) {
  return {
    /**
     * Perform a view transition (fade out, replace content, fade in)
     * @param {Function} contentLoader - Async function that replaces container content
     * @returns {Promise<void>}
     */
    async transition(contentLoader) {
      // Fade out
      await fadeOut(viewContainer, 200);

      // Load new content
      await contentLoader();

      // Fade in
      await fadeIn(viewContainer, 300);
    },
  };
}

/**
 * Animate scroll to element
 * @param {Element} element - Element to scroll to
 * @param {number} duration - Duration in milliseconds (default: 500)
 */
export function scrollToElement(element, duration = 500) {
  if (prefersReducedMotion()) {
    element.scrollIntoView();
    return;
  }

  const targetTop = element.getBoundingClientRect().top + window.scrollY;
  const startTop = window.scrollY;
  const distance = targetTop - startTop;
  const startTime = Date.now();

  function animateScroll() {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / duration, 1);

    // Ease in-out cubic
    const easeProgress = progress < 0.5
      ? 4 * progress * progress * progress
      : 1 - Math.pow(-2 * progress + 2, 3) / 2;

    window.scrollTo(0, startTop + distance * easeProgress);

    if (progress < 1) {
      requestAnimationFrame(animateScroll);
    }
  }

  requestAnimationFrame(animateScroll);
}

/**
 * Pulse animation for elements
 * Adds a subtle pulsing effect to draw attention
 * @param {Element} element - Element to pulse
 * @param {number} count - Number of pulses (default: 2)
 * @param {number} duration - Duration per pulse in ms (default: 300)
 * @returns {Promise<void>}
 */
export async function pulse(element, count = 2, duration = 300) {
  if (prefersReducedMotion()) {
    return;
  }

  for (let i = 0; i < count; i++) {
    await fadeOut(element, duration / 2);
    await fadeIn(element, duration / 2);
  }
}
