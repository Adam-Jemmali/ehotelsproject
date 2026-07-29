/**
 * API Integration Module
 */

/**
 * Generic API call wrapper
 * @param {string} url - API endpoint URL
 * @param {string} method - HTTP method (GET, POST, PUT, DELETE)
 * @param {Object|null} data - Request payload for POST/PUT requests
 * @returns {Promise<Object>} - Parsed JSON response
 * @throws {Error} - Network or API error
 */
export async function apiCall(url, method = 'GET', data = null) {
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
  };

  if (data && (method === 'POST' || method === 'PUT')) {
    options.body = JSON.stringify(data);
  }

  try {
    const response = await fetch(url, options);

    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('API call error:', error);
    throw error;
  }
}

/**
 * Search for hotels with advanced parameters
 * @param {Object} params - Search parameters
 * @param {string} params.destination - City or hotel name
 * @param {string} params.checkIn - Check-in date (YYYY-MM-DD)
 * @param {string} params.checkOut - Check-out date (YYYY-MM-DD)
 * @param {number} params.guests - Number of guests
 * @param {number} params.minPrice - Minimum price filter
 * @param {number} params.maxPrice - Maximum price filter
 * @param {string} params.sortBy - Sort criteria
 * @returns {Promise<Object>} - Search results
 */
export async function searchHotels(params) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      searchParams.append(key, value);
    }
  });

  const url = `/recherche-avance?${searchParams.toString()}`;
  return apiCall(url, 'GET');
}

/**
 * Book a hotel reservation
 * @param {Object} bookingData - Booking information
 * @param {string} bookingData.hotelId - Hotel ID
 * @param {string} bookingData.checkIn - Check-in date (YYYY-MM-DD)
 * @param {string} bookingData.checkOut - Check-out date (YYYY-MM-DD)
 * @param {number} bookingData.guests - Number of guests
 * @param {string} bookingData.firstName - Guest first name
 * @param {string} bookingData.lastName - Guest last name
 * @param {string} bookingData.email - Guest email
 * @param {string} bookingData.phone - Guest phone number
 * @returns {Promise<Object>} - Booking confirmation
 */
export async function bookHotel(bookingData) {
  return apiCall('/reservation', 'POST', bookingData);
}
