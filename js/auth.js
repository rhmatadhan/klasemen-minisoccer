const ADMIN_PASSWORD = "hmti2026m";
const ADMIN_SESSION_KEY = "minsoc-admin-session";
const ADMIN_ATTEMPTS_KEY = "minsoc-admin-attempts";
const MAX_ADMIN_ATTEMPTS = 3;

const isAdminLoggedIn = () => sessionStorage.getItem(ADMIN_SESSION_KEY) === "true";
const setAdminLoggedIn = () => sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
const clearAdminLoggedIn = () => sessionStorage.removeItem(ADMIN_SESSION_KEY);

const getAdminAttempts = () => Number(sessionStorage.getItem(ADMIN_ATTEMPTS_KEY) || 0);
const resetAdminAttempts = () => sessionStorage.removeItem(ADMIN_ATTEMPTS_KEY);
const recordAdminFailedAttempt = () =>
  sessionStorage.setItem(ADMIN_ATTEMPTS_KEY, String(getAdminAttempts() + 1));
const isAdminLocked = () => getAdminAttempts() >= MAX_ADMIN_ATTEMPTS;

const requireAdminAccess = () => {
  if (!isAdminLoggedIn()) {
    window.location.href = "index.html";
  }
};

window.isAdminLoggedIn = isAdminLoggedIn;
window.setAdminLoggedIn = setAdminLoggedIn;
window.clearAdminLoggedIn = clearAdminLoggedIn;
window.resetAdminAttempts = resetAdminAttempts;
window.recordAdminFailedAttempt = recordAdminFailedAttempt;
window.isAdminLocked = isAdminLocked;
window.ADMIN_PASSWORD = ADMIN_PASSWORD;
window.isAdmin = isAdminLoggedIn();
