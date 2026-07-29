/**
 * Pub-Sub State Management System
 */

/**
 * Internal state object
 */
const state = {
  currentView: 'search',
  searchParams: {},
  results: [],
  selectedHotel: null,
  bookingData: null,
  loading: false,
  error: null,
};

/**
 * Subscribers registry
 */
const subscribers = {};
let subscriberId = 0;

/**
 * Notify all subscribers with the current state
 * @private
 */
function notifySubscribers() {
  Object.values(subscribers).forEach((callback) => {
    callback({ ...state });
  });
}

/**
 * Get the current state
 * @returns {Object} - Copy of current state
 */
export function getState() {
  return { ...state };
}

/**
 * Update state with partial updates
 * @param {Object} updates - Object with state updates
 */
export function setState(updates) {
  Object.assign(state, updates);
  notifySubscribers();
}

/**
 * Get current search parameters
 * @returns {Object} - Search parameters
 */
export function getSearchParams() {
  return { ...state.searchParams };
}

/**
 * Set search parameters
 * @param {Object} params - Search parameters object
 */
export function setSearchParams(params) {
  state.searchParams = { ...params };
  notifySubscribers();
}

/**
 * Set search results
 * @param {Array} results - Array of hotel results
 */
export function setResults(results) {
  state.results = results;
  notifySubscribers();
}

/**
 * Set current view
 * @param {string} view - View name (e.g., 'search', 'results', 'booking')
 */
export function setCurrentView(view) {
  state.currentView = view;
  notifySubscribers();
}

/**
 * Set loading state
 * @param {boolean} loading - Loading state
 */
export function setLoading(loading) {
  state.loading = loading;
  notifySubscribers();
}

/**
 * Set error message
 * @param {string|null} error - Error message or null
 */
export function setError(error) {
  state.error = error;
  notifySubscribers();
}

/**
 * Set booking data
 * @param {Object|null} bookingData - Booking data object or null
 */
export function setBookingData(bookingData) {
  state.bookingData = bookingData;
  notifySubscribers();
}

/**
 * Subscribe to state changes
 * @param {Function} callback - Function to call with new state
 * @returns {Function} - Unsubscribe function
 */
export function subscribe(callback) {
  const id = subscriberId++;
  subscribers[id] = callback;

  // Return unsubscribe function
  return function unsubscribe() {
    delete subscribers[id];
  };
}
