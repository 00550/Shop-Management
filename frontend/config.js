const isLocalhost =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

window.APP_CONFIG = {
    API_BASE_URL: isLocalhost
        ? "http://localhost:5000"
        : "https://billingdesk-api.onrender.com"
};