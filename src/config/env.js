const mockAuthFlag = import.meta.env.VITE_MOCK_AUTH;

export const ENV = {
  API_BASE_URL:
    import.meta.env.VITE_API_BASE_URL || "https://api.insanjo.com",

  isQA: import.meta.env.VITE_QA === "true",

  // Google Identity Services web client ID (OAuth "Web application" client).
  // Google sign-in buttons stay inert until this is set.
  GOOGLE_CLIENT_ID: import.meta.env.VITE_GOOGLE_CLIENT_ID || "",

  // Mock authentication is opt-in, never enabled automatically in development.
  useMockAuth: mockAuthFlag === "true",
};