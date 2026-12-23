
// ========================================
// OWNER DASHBOARD AUTH
// ========================================

const token = localStorage.getItem("token");
const userData = localStorage.getItem("user");

if (!token) {
    window.location.replace("login.html");
} else {
    initializeDashboard();
}


// ========================================
// INITIALIZE DASHBOARD
// ========================================

function initializeDashboard() {

    if (!userData) {
        console.error("User data not found");
        window.location.replace("login.html");
        return;
    }

    try {

        const user = JSON.parse(userData);

        // Check owner role
        if (user.role !== "owner") {
            alert("Access denied. Owner account required.");
            window.location.replace("login.html");
            return;
        }

        displayOwnerInfo(user);

    } catch (error) {

        console.error("Invalid user data:", error);
        localStorage.removeItem("user");
        window.location.replace("login.html");

    }
}


// ========================================
// DISPLAY OWNER INFORMATION
// ========================================

function displayOwnerInfo(user) {

    const ownerInfo = document.getElementById("ownerInfo");

    if (ownerInfo) {

        ownerInfo.innerHTML = `
            <p>
                <strong>Owner:</strong>
                ${user.name || "-"}
            </p>

            <p>
                <strong>Email:</strong>
                ${user.email || "-"}
            </p>

            <p>
                <strong>Role:</strong>
                ${user.role || "-"}
            </p>
        `;

    }

}


// ========================================
// BUTTON FUNCTIONS
// ========================================

function addShop() {
    window.location.href = "add-shop.html";
}

function viewShops() {
    window.location.href = "shops.html";
}

// All shops' transactions
function viewTransactions() {
    window.location.href = "owner-transactions.html";
}

// Monthly report
function viewMonthlyReport() {
    window.location.href = "monthly-report.html";
}


// ========================================
// LOGOUT
// ========================================

function logout() {

    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("selectedShopId");

    window.location.replace("login.html");

}
