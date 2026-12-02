import api from "./webApi";

export const getUserCurrency = async () => {
  try {
    const res = await api.get("/pages/currency");
    return res.data; // { success: true, currency: "NGN" }
  } catch (err) {
    console.error("Error fetching user currency:", err);
    return { success: false, currency: "NGN" };
  }
};