
const token = localStorage.getItem("token");
const shopId = localStorage.getItem("selectedShopId");

// Check login
if (!token) {
    window.location.href = "login.html";
}

// Check selected shop
if (!shopId) {
    alert("Please select a shop first.");
    window.location.href = "shops.html";
}

// Load selected shop
async function loadShop() {
    try {
        const response = await fetch(
            `${window.APP_CONFIG.API_BASE_URL}/api/shop/${shopId}`,
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Unable to load shop");
            window.location.href = "shops.html";
            return;
        }

        const shop = data.shop;

        document.getElementById("shopName").textContent =
            shop.shopName;

        document.getElementById("shopInfo").textContent =
            `${shop.shopAddress} | ${shop.phone || "No phone"}`;

    } catch (error) {
        console.error("Shop loading error:", error);
        alert("Unable to connect to server.");
    }
}

// Navigation
function goBack() {
    window.location.href = "shops.html";
}

function openBilling() {
    window.location.href = "billing.html";
}

function openProducts() {
    window.location.href = "products.html";
}

function openCustomers() {
    window.location.href = "customers.html";
}

function openTransactions() {
    window.location.href = "transactions.html";
}

function openStaff() {
    window.location.href = "staff.html";
}

function viewMonthlyReport() {
    window.location.href = "monthly-report.html";
}

// Logout
function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("selectedShopId");

    window.location.href = "login.html";
}

// Staff cannot use owner-only pages, so hide those controls
let currentUser = null;

try {
    currentUser = JSON.parse(localStorage.getItem("user") || "null");
} catch (error) {
    currentUser = null;
}

if (currentUser?.role === "staff") {
    document.querySelector(".back").style.display = "none";
    document.querySelector('[onclick="openStaff()"]').closest(".card").style.display = "none";
    document.querySelector(".monthly-report-card").style.display = "none";
}

// Load only when required data exists
if (token && shopId) {
    loadShop();
}
