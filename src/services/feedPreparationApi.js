import API from "../api/axios";

/**
 * Fetches all feed preparation records.
 * @returns {Promise<Object>} - Raw backend response
 */
export const getFeeds = async (params) => {
  try {
    const response = await API.get("/api/feed-preparation", { params });
    return response;
  } catch (error) {
    console.error("Error fetching feed preparation data:", error);
    throw error;
  }
};

/**
 * Creates a new feed preparation entry.
 * @param {Object} payload
 * @returns {Promise<Object>}
 */
export const createFeed = async (payload) => {
  try {
    const response = await API.post("/api/feed-preparation", payload);
    return response.data;
  } catch (error) {
    console.error("Error creating feed preparation entry:", error);
    throw error;
  }
};

/**
 * Updates an existing feed preparation entry.
 * @param {string|number} id
 * @param {Object} payload
 * @returns {Promise<Object>}
 */
export const updateFeed = async (id, payload) => {
  try {
    const response = await API.put(`/api/feed-preparation/${id}`, payload);
    return response.data;
  } catch (error) {
    console.error("Error updating feed preparation entry:", error);
    throw error;
  }
};
