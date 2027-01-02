
import api from "./webApi";

const handleError = (error, fallback) => ({
  success: false,
  data: null,
  message:
    error?.response?.data?.message ||
    error?.userMessage ||
    fallback,
  status: error?.response?.status,
});

export const fetchVendorHistory = async ({
  limit = 20,
  cursor,
  type,
} = {}) => {
  try {
    const params = { limit };

    if (cursor != null) params.cursor = cursor;
    if (type) params.type = type;

    const response = await api.get("/vendorHistory", { params });

    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    return handleError(error, "Failed to load activity.");
  }
};

export const removeVendorHistoryEntry = async (id) => {
  try {
    const response = await api.delete(`/vendorHistory/${id}`);

    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    return handleError(error, "Failed to remove activity.");
  }
};

export const clearVendorHistory = async () => {
  try {
    const response = await api.delete("/vendorHistory");

    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    return handleError(error, "Failed to clear activity.");
  }
};
