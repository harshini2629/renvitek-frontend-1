import API from "../api/axios";

/**
 * Fetches CBG data based on provided parameters.
 * @param {Object} params - Query parameters (e.g., date, plant_id)
 * @returns {Promise<Array>} - Raw backend response data
 */
export const getCBGData = async (params) => {
  try {
    const response = await API.get("/api/cbg", { params });
    // Normalize response: return data array directly
    return Array.isArray(response.data) ? response.data : (response.data?.data || []);
  } catch (error) {
    console.error("Error fetching CBG data:", error);
    throw error;
  }
};

/**
 * Creates a new CBG entry.
 * @param {Object} payload - Data from form, sent without transformation
 * @returns {Promise<Object>} - Raw backend response
 */
export const createCBGEntry = async (payload) => {
  try {
    const response = await API.post("/api/cbg", payload);
    return response.data;
  } catch (error) {
    console.error("Error creating CBG entry:", error);
    throw error;
  }
};

/**
 * Updates an existing CBG entry.
 * @param {string|number} id - Record ID
 * @param {Object} payload - Updated data, sent without transformation
 * @returns {Promise<Object>} - Raw backend response
 */
export const updateCBGEntry = async (id, payload) => {
  try {
    const response = await API.put(`/api/cbg/${id}`, payload);
    return response.data;
  } catch (error) {
    console.error("Error updating CBG entry:", error);
    throw error;
  }
};

/**
 * Fetches CBG totals.
 * @returns {Promise<Object>} - Raw backend response
 */
export const getCBGTotals = async () => {
  try {
    const response = await API.get("/api/cbg/totals");
    return response.data;
  } catch (error) {
    console.error("Error fetching CBG totals:", error);
    throw error;
  }
};
