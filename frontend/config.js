// =====================================================
// FRONTEND CONFIG
// After deploying the backend, put its URL below.
// Local development uses http://localhost:5000 automatically.
// =====================================================
window.APP_CONFIG = {
    API_BASE_URL:
        (location.hostname === "localhost" || location.hostname === "127.0.0.1")
            ? "http://localhost:5000"
            : "https://YOUR-BACKEND.onrender.com"
};
