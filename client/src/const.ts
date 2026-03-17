export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

// Redirect to local login page instead of Manus OAuth
export const getLoginUrl = (returnPath?: string) => {
  const path = returnPath || "/";
  return `/login?returnTo=${encodeURIComponent(path)}`;
};
