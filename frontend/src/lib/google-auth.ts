import { API_BASE_URL } from "@/lib/api";

// Agree these values with the backend team.
export const GOOGLE_REDIRECT_PATH = "/api/auth/google/redirect";
export const GOOGLE_TOKEN_PARAM = "token";

export const googleRedirectUrl = () => `${API_BASE_URL}${GOOGLE_REDIRECT_PATH}`;