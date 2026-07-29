/**
 * Main Application Initialization and Router
 * Handles view routing, search, results, and booking flows
 */

import { getState, setState, subscribe, getSearchParams, setSearchParams, setResults, setLoading, setError, setCurrentView } from './state.js';
import { apiCall, searchHotels, bookHotel } from './api.js';
import { qs, qsa, qsId, debounce, formatPrice, prefersReducedMotion } from './utils.js';
import { renderComponent, loadComponent } from './component-loader.js';
import { fadeOut, fadeIn, initParallax, scrollToElement, pulse } from './animations.js';

/**
 * Current view container
 */
let currentViewContainer = null;

/**
 * Router function to navigate between views
 * Performs fade transition: fade out -> load component -> fade in
 * @param {string} viewName - View name (hero, search, results, booking)
 * @returns {Promise<void>}
 */
export async function router(viewName) {
  // Validate view name
  const validViews = ['hero', 'search', 'results', 'booking'];
  if (!validViews.includes(viewName)) {
    console.error(`Invalid view name: ${viewName}`);
    return;
  }

  // Update current view in state
  setCurrentView(viewName);

  // Get or create main view container
  if (!currentViewContainer) {
    currentViewContainer = qsId('main-view');
    if (!currentViewContainer) {
      console.error('Main view container #main-view not found');
      return;
    }
  }

  try {
    // Fade out current content
    await fadeOut(currentViewContainer, 200);

    // Load new component
    try {
      await renderComponent('main-view', viewName);
    } catch (error) {
      // If component doesn't exist, use fallback
      console.warn(`Component ${viewName} not found, using fallback`);
      currentViewContainer.innerHTML = `<div class="card"><h2>${viewName.charAt(0).toUpperCase() + viewName.slice(1)} View</h2><p>Loading...</p></div>`;
    }

    // Re-initialize handlers for new view
    if (viewName === 'search') {
      initSearchHandlers();
    } else if (viewName === 'results') {
      initResultsHandlers();
    } else if (viewName === 'booking') {
      initBookingHandlers();
    } else if (viewName === 'hero') {
      const heroEl = currentViewContainer.querySelector('[data-parallax]');
      if (heroEl) {
        initParallax(heroEl);
      }
    }

    // Fade in new content
    await fadeIn(currentViewContainer, 300);

    // Scroll to top of view if not hero
    if (viewName !== 'hero') {
      scrollToElement(currentViewContainer, 300);
    }
  } catch (error) {
    console.error(`Error routing to view '${viewName}':`, error);
    setError(`Failed to load view: ${viewName}`);
  }
}

/**
 * Attach search input listeners with debouncing
 * Updates state and triggers search on value changes
 */
function initSearchHandlers() {
  const searchFields = [
    'search-checkin',
    'search-checkout',
    'search-capacity',
    'search-area',
    'search-chain',
    'search-category',
    'search-num-rooms',
    'search-price-max',
  ];

  const debouncedSearch = debounce(performSearch, 250);

  searchFields.forEach((fieldId) => {
    const field = qsId(fieldId);
    if (field) {
      field.addEventListener('input', () => {
        debouncedSearch();
      });

      // Also trigger on change for select elements
      field.addEventListener('change', () => {
        debouncedSearch();
      });
    }
  });

  // Add enter key handler for date inputs
  const dateInputs = ['search-checkin', 'search-checkout'];
  dateInputs.forEach((fieldId) => {
    const field = qsId(fieldId);
    if (field) {
      field.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          performSearch();
        }
      });
    }
  });
}

/**
 * Perform hotel search with current parameters
 * Calls API, updates state, and routes to results view
 */
async function performSearch() {
  try {
    setLoading(true);
    setError(null);

    // Collect search parameters from form
    const params = {
      datecheckin: qs('#search-checkin')?.value || null,
      datecheckout: qs('#search-checkout')?.value || null,
      capacite: qs('#search-capacity')?.value || null,
      superficie: qs('#search-area')?.value || null,
      chaine: qs('#search-chain')?.value || null,
      categorie: qs('#search-category')?.value || null,
      nombre_chambres: qs('#search-num-rooms')?.value || null,
      prix_max: qs('#search-price-max')?.value || null,
    };

    // Update state with search params
    setSearchParams(params);

    // Call API
    const response = await searchHotels(params);

    // Extract results
    const results = response.resultats || [];

    // Update state with results
    setResults(results);

    setLoading(false);

    // Route to results view
    if (results.length > 0) {
      await router('results');
    } else {
      setError('No results found for your search criteria');
    }
  } catch (error) {
    console.error('Search error:', error);
    setError(error.message || 'Failed to perform search');
    setLoading(false);
  }
}

/**
 * Initialize results view handlers
 * Renders hotel cards grid from search results
 */
function initResultsHandlers() {
  const state = getState();
  const results = state.results || [];
  const resultsContainer = qsId('results-grid');

  if (!resultsContainer) {
    console.warn('Results grid container #results-grid not found');
    return;
  }

  // Clear container
  resultsContainer.innerHTML = '';

  if (results.length === 0) {
    resultsContainer.innerHTML = '<p class="text-center text-gray-500">No hotels found</p>';
    return;
  }

  // Render hotel cards
  results.forEach((hotel, index) => {
    const card = createHotelCard(hotel, index);
    resultsContainer.appendChild(card);
  });

  // Add click handlers to booking buttons
  const bookingButtons = qsa('[data-book-hotel]');
  bookingButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const hotelId = btn.getAttribute('data-book-hotel');
      const hotel = results.find(h => String(h.idhotel) === hotelId);
      if (hotel) {
        populateBookingForm(hotel);
        router('booking');
      }
    });
  });
}

/**
 * Create a hotel card element
 * @param {Object} hotel - Hotel object from search results
 * @param {number} index - Card index for animation
 * @returns {Element} - Card element
 */
function createHotelCard(hotel, index) {
  const card = document.createElement('div');
  card.className = 'bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow';
  card.style.animationDelay = `${index * 50}ms`;

  const stars = Array(hotel.categorie || 0).fill('★').join('');

  card.innerHTML = `
    <div class="bg-gradient-to-r from-blue-400 to-blue-300 h-32 flex items-center justify-center">
      <div class="text-white text-4xl font-bold">${hotel.nom ? hotel.nom.charAt(0) : '?'}</div>
    </div>
    <div class="p-4">
      <h3 class="text-lg font-semibold text-gray-800 mb-1">${hotel.nom || 'Unnamed Hotel'}</h3>
      <div class="text-yellow-500 text-sm mb-2">${stars}</div>
      <div class="space-y-1 text-sm text-gray-600 mb-3">
        <p><span class="font-medium">Room:</span> #${hotel.numchambre}</p>
        <p><span class="font-medium">Capacity:</span> ${hotel.capacite || 'N/A'}</p>
        <p><span class="font-medium">Price:</span> <span class="text-green-600 font-semibold">${formatPrice(hotel.prix)}</span></p>
      </div>
      <button data-book-hotel="${hotel.idhotel}" class="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold py-2 px-3 rounded transition-colors">
        Book Now
      </button>
    </div>
  `;

  return card;
}

/**
 * Populate booking form with hotel details
 * @param {Object} hotel - Hotel object
 */
function populateBookingForm(hotel) {
  const state = getState();

  qs('#booking-hotel-id')?.setAttribute('value', hotel.idhotel);
  qs('#booking-room-number')?.setAttribute('value', hotel.numchambre);
  qs('#booking-hotel-name')?.textContent = hotel.nom || 'Unknown Hotel';

  // Pre-fill dates from search params if available
  const searchParams = getSearchParams();
  if (searchParams.datecheckin) {
    qs('#booking-checkin')?.setAttribute('value', searchParams.datecheckin);
  }
  if (searchParams.datecheckout) {
    qs('#booking-checkout')?.setAttribute('value', searchParams.datecheckout);
  }
}

/**
 * Initialize booking view handlers
 * Attach click handler to booking button
 */
function initBookingHandlers() {
  const bookingBtn = qsId('btn-book-confirm');
  const resultBox = qsId('booking-result');

  if (!bookingBtn) {
    console.warn('Booking button #btn-book-confirm not found');
    return;
  }

  bookingBtn.addEventListener('click', async () => {
    try {
      setLoading(true);

      // Collect booking form data
      const bookingData = {
        idclient: parseInt(qs('#booking-client-id')?.value || '0') || null,
        numchambre: parseInt(qs('#booking-room-number')?.value || '0') || null,
        idhotel: parseInt(qs('#booking-hotel-id')?.value || '0') || null,
        datecheckin: qs('#booking-checkin')?.value || null,
        datecheckout: qs('#booking-checkout')?.value || null,
      };

      // Validate required fields
      if (!bookingData.idclient || !bookingData.numchambre || !bookingData.idhotel || !bookingData.datecheckin || !bookingData.datecheckout) {
        throw new Error('Please fill in all required fields');
      }

      // Call API
      const response = await bookHotel(bookingData);

      setLoading(false);

      // Display success message
      if (resultBox) {
        resultBox.className = 'bg-green-100 text-green-800 rounded p-4';
        const message = `
          <h3 class="font-semibold mb-2">Booking Confirmed!</h3>
          <p><strong>Reservation #:</strong> ${response.idreservation || 'N/A'}</p>
          <p><strong>Room #:</strong> ${response.numchambre}</p>
          <p><strong>Hotel ID:</strong> ${response.idhotel}</p>
          <p><strong>Check-in:</strong> ${response.datecheckin}</p>
          <p><strong>Check-out:</strong> ${response.datecheckout}</p>
        `;
        resultBox.innerHTML = message;

        // Pulse the result box
        await pulse(resultBox, 1, 200);
      }

      setError(null);
    } catch (error) {
      console.error('Booking error:', error);
      setLoading(false);
      setError(error.message || 'Failed to complete booking');

      if (resultBox) {
        resultBox.className = 'bg-red-100 text-red-800 rounded p-4';
        resultBox.textContent = `Error: ${error.message || 'Booking failed'}`;
      }
    }
  });

  // Add back to search button
  const backBtn = qsId('btn-back-to-search');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      router('search');
    });
  }
}

/**
 * Initialize the application
 * Loads nav and hero, sets up event handlers, subscribes to state
 */
async function initApp() {
  console.log('Initializing eHotels application...');

  try {
    // Load navigation component if exists
    try {
      await renderComponent('nav-container', 'nav');
    } catch (error) {
      console.warn('Navigation component not found, skipping');
    }

    // Load hero component
    try {
      currentViewContainer = qsId('main-view');
      if (!currentViewContainer) {
        // Create main view container if doesn't exist
        const container = document.createElement('div');
        container.id = 'main-view';
        document.body.appendChild(container);
        currentViewContainer = container;
      }

      await renderComponent('main-view', 'hero');

      // Initialize parallax on hero
      const heroEl = currentViewContainer.querySelector('[data-parallax]');
      if (heroEl) {
        initParallax(heroEl);
      }
    } catch (error) {
      console.warn('Hero component not found, using fallback');
      currentViewContainer = qsId('main-view') || document.createElement('div');
      currentViewContainer.id = 'main-view';
      currentViewContainer.innerHTML = '<div class="card"><h2>Welcome to eHotels</h2><p>Find your perfect hotel stay</p></div>';
    }

    // Initialize animation on hero (if view transitions exist)
    if (prefersReducedMotion()) {
      currentViewContainer.style.opacity = '1';
    } else {
      await fadeIn(currentViewContainer, 300);
    }

    // Initialize search handlers (for existing form if on same page)
    initSearchHandlers();

    // Subscribe to state changes for reactive updates
    subscribe((newState) => {
      console.log('State updated:', newState);

      // Update loading indicator if exists
      const loadingIndicator = qsId('loading-indicator');
      if (loadingIndicator) {
        loadingIndicator.style.display = newState.loading ? 'block' : 'none';
      }

      // Update error message if exists
      const errorMessage = qsId('error-message');
      if (errorMessage) {
        if (newState.error) {
          errorMessage.textContent = newState.error;
          errorMessage.style.display = 'block';
        } else {
          errorMessage.style.display = 'none';
        }
      }
    });

    console.log('eHotels application initialized successfully');
  } catch (error) {
    console.error('Application initialization error:', error);
    setError('Failed to initialize application');
  }
}

/**
 * Auto-initialize on DOMContentLoaded
 */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  // Document already loaded
  initApp();
}

/**
 * Export router to global scope for component access
 */
window.router = router;
window.performSearch = performSearch;

/**
 * Export other utilities for external access
 */
export {
  initSearchHandlers,
  initResultsHandlers,
  initBookingHandlers,
  performSearch,
};
