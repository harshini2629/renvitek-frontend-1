import API from "../api/axios";

/**
 * Fetches RRR data based on provided parameters.
 * @param {Object} params - Query parameters (e.g., date, plant_id)
 * @returns {Promise<Array>} - Raw backend response data
 */
export const getRRRData = async (params) => {
  try {
    const response = await API.get("/api/rrr", { params });
    // Normalize response: return data array directly
    return Array.isArray(response.data) ? response.data : (response.data?.data || []);
  } catch (error) {
    console.error("Error fetching RRR data:", error);
    throw error;
  }
};

/**
 * Creates a new RRR entry.
 * @param {Object} payload - Data from form, sent without transformation
 * @returns {Promise<Object>} - Raw backend response
 */
export const createRRREntry = async (payload) => {
  try {
    const response = await API.post("/api/rrr", payload);
    return response.data;
  } catch (error) {
    console.error("Error creating RRR entry:", error);
    throw error;
  }
};

/**
 * Updates an existing RRR entry.
 * @param {string|number} id - Record ID
 * @param {Object} payload - Updated data, sent without transformation
 * @returns {Promise<Object>} - Raw backend response
 */
export const updateRRREntry = async (id, payload) => {
  try {
    const response = await API.put(`/api/rrr/${id}`, payload);
    return response.data;
  } catch (error) {
    console.error("Error updating RRR entry:", error);
    throw error;
  }
};
