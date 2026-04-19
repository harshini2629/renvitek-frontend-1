import API from "../api/axios";

/**
 * Fetches CBG Critical data based on provided parameters.
 * @param {Object} params - Query parameters (e.g., date, plant_id)
 * @returns {Promise<Array>} - Raw backend response data
 */
export const getCBGCriticalData = async (params) => {
  try {
    const response = await API.get("/api/cbg-critical", { params });
    // Normalize response: return data array directly
    return Array.isArray(response.data) ? response.data : (response.data?.data || []);
  } catch (error) {
    console.error("Error fetching CBG Critical data:", error);
    throw error;
  }
};

/**
 * Creates a new CBG Critical entry.
 * @param {Object} payload - Data from form, sent without transformation
 * @returns {Promise<Object>} - Raw backend response
 */
export const createCBGCriticalEntry = async (payload) => {
  try {
    const response = await API.post("/api/cbg-critical", payload);
    return response.data;
  } catch (error) {
    console.error("Error creating CBG Critical entry:", error);
    throw error;
  }
};

/**
 * Updates an existing CBG Critical entry.
 * @param {string|number} id - Record ID
 * @param {Object} payload - Updated data, sent without transformation
 * @returns {Promise<Object>} - Raw backend response
 */
export const updateCBGCriticalEntry = async (id, payload) => {
  try {
    const response = await API.put(`/api/cbg-critical/${id}`, payload);
    return response.data;
  } catch (error) {
    console.error("Error updating CBG Critical entry:", error);
    throw error;
  }
};

/**
 * Fetches CBG Critical totals.
 * @returns {Promise<Object>} - Raw backend response
 */
export const getCBGCriticalTotals = async () => {
  try {
    const response = await API.get("/api/cbg-critical/totals");
    return response.data;
  } catch (error) {
    console.error("Error fetching CBG Critical totals:", error);
    throw error;
  }
};

/**
 * Fetches list of digesters for CBG Critical.
 * @returns {Promise<Array>} - Raw backend response
 */
export const getCBGCriticalDigesters = async () => {
  try {
    const response = await API.get("/api/cbg-critical/digesters");
    return response.data;
  } catch (error) {
    console.error("Error fetching CBG Critical digesters:", error);
    throw error;
  }
};
