/**
 * Dynamic Component Loader with Caching
 * Fetches, caches, and renders HTML components
 */

/**
 * In-memory cache for loaded components
 * @type {Object<string, string>}
 */
const componentCache = {};

/**
 * Load a component HTML from the server and cache it
 * @param {string} componentName - Name of the component (without .html)
 * @returns {Promise<string>} - Component HTML content
 * @throws {Error} - If component cannot be fetched
 */
export async function loadComponent(componentName) {
  // Check cache first
  if (componentCache[componentName]) {
    return componentCache[componentName];
  }

  try {
    const url = `/templates/components/${componentName}.html`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Failed to load component '${componentName}': ${response.status} ${response.statusText}`);
    }

    const html = await response.text();

    // Cache the component
    componentCache[componentName] = html;

    return html;
  } catch (error) {
    console.error(`Error loading component '${componentName}':`, error);
    throw error;
  }
}

/**
 * Render a component into a container
 * Loads the component, injects it into the DOM, and dispatches 'componentLoaded' event
 * @param {string} containerId - ID of the container element
 * @param {string} componentName - Name of the component to load
 * @returns {Promise<Element>} - The rendered container element
 * @throws {Error} - If container doesn't exist or component can't be loaded
 */
export async function renderComponent(containerId, componentName) {
  const container = document.getElementById(containerId);

  if (!container) {
    throw new Error(`Container with ID '${containerId}' not found`);
  }

  try {
    const html = await loadComponent(componentName);

    // Inject HTML into container
    container.innerHTML = html;

    // Dispatch custom event to notify that component has loaded
    const event = new CustomEvent('componentLoaded', {
      detail: {
        componentName,
        containerId,
        container,
      },
    });

    document.dispatchEvent(event);

    return container;
  } catch (error) {
    console.error(`Error rendering component '${componentName}' to container '${containerId}':`, error);
    throw error;
  }
}

/**
 * Clear the component cache
 * Useful for development or forcing component reload
 * @param {string|null} componentName - Specific component to clear, or null for all
 */
export function clearCache(componentName = null) {
  if (componentName) {
    delete componentCache[componentName];
  } else {
    Object.keys(componentCache).forEach(key => {
      delete componentCache[key];
    });
  }
}

/**
 * Get cache statistics
 * @returns {Object} - Object with cache info
 */
export function getCacheStats() {
  return {
    cachedComponents: Object.keys(componentCache),
    cacheSize: Object.keys(componentCache).length,
  };
}
