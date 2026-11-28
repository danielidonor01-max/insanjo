const mockAuthFlag = import.meta.env.VITE_MOCK_AUTH;

export const ENV = {
  API_BASE_URL:
    import.meta.env.VITE_API_BASE_URL || "https://api.insanjo.com",

  isQA: import.meta.env.VITE_QA === "true",

  // Mock authentication is opt-in, never enabled automatically in development.
  useMockAuth: mockAuthFlag === "true",
};