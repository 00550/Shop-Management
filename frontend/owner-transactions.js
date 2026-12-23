
const token = localStorage.getItem("token");

let userData = null;

try {
    userData = JSON.parse(localStorage.getItem("user") || "null");
} catch (error) {
    userData = null;
}

const API_BASE_URL = window.APP_CONFIG?.API_BASE_URL;

const container = document.getElementById("transactionsContainer");
const message = document.getElementById("message");


// ========================================
// AUTHENTICATION
// ========================================

if (!token) {
    window.location.replace("login.html");
}

if (!userData || userData.role !== "owner") {
    alert("Owner access required.");
    window.location.replace("login.html");
}


// ========================================
// HELPER FUNCTIONS
// ========================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);

}

function money(value) {

    return "₹" + Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

}

function formatDate(value) {

    if (!value) return "-";

    return new Date(value).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });

}


// ========================================
// LOAD ALL SHOP TRANSACTIONS
// ========================================

const shopFilter = document.getElementById("shopFilter");
const prevPage = document.getElementById("prevPage");
const nextPage = document.getElementById("nextPage");

let currentPage = 1;
let latestRequest = 0;

async function loadShopOptions() {

    try {

        const response = await fetch(`${API_BASE_URL}/api/shop`, {
            headers: { Authorization: `Bearer ${token}` }
        });

        const data = await response.json();

        if (!response.ok) return;

        (data.shops || []).forEach(shop => {
            const option = document.createElement("option");
            option.value = shop._id;
            option.textContent = shop.shopName;
            shopFilter.appendChild(option);
        });

    } catch (error) {

        console.error("Shop list error:", error);

    }

}

shopFilter.addEventListener("change", () => {
    currentPage = 1;
    loadTransactions();
});

prevPage.addEventListener("click", () => {
    currentPage -= 1;
    loadTransactions();
});

nextPage.addEventListener("click", () => {
    currentPage += 1;
    loadTransactions();
});

async function loadTransactions() {

    const requestId = ++latestRequest;

    prevPage.disabled = true;
    nextPage.disabled = true;

    try {

        message.textContent = "Loading transactions...";

        const response = await fetch(
            `${API_BASE_URL}/api/transactions?shopId=${encodeURIComponent(shopFilter.value)}&limit=100&page=${currentPage}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        // Ignore an older reply if the filter or page changed meanwhile
        if (requestId !== latestRequest) return;

        if (!response.ok) {
            throw new Error(
                data.message || "Failed to load transactions"
            );
        }

        const transactions = data.transactions || [];

        // ====================================
        // UPDATE SUMMARY
        // ====================================

        const summary = data.summary || {};

        document.getElementById("pageInfo").textContent =
            `Page ${data.page} of ${Math.max(data.pages, 1)}`;

        prevPage.disabled = data.page <= 1;
        nextPage.disabled = data.page >= data.pages;

        document.getElementById("totalTransactions").textContent =
            data.total ?? transactions.length;

        document.getElementById("activeBills").textContent =
            summary.activeCount || 0;

        document.getElementById("voidedBills").textContent =
            summary.voidCount || 0;

        document.getElementById("totalSales").textContent =
            money(summary.totalSales);


        // ====================================
        // EMPTY RESULT
        // ====================================

        if (transactions.length === 0) {

            container.innerHTML = `
                <tr>
                    <td colspan="9" class="empty">
                        No transactions found.
                    </td>
                </tr>
            `;

            message.textContent = "Total transactions: 0";

            return;
        }

        // ====================================
        // DISPLAY TRANSACTIONS
        // ====================================

        container.innerHTML = transactions.map(transaction => {

            const shopName =
                transaction.shop?.shopName || "Unknown Shop";

            const status = transaction.status || "unknown";

            return `

                <tr>

                    <td class="shop-name">
                        ${escapeHTML(shopName)}
                    </td>

                    <td>
                        ${escapeHTML(transaction.invoiceNumber)}
                    </td>

                    <td>
                        ${escapeHTML(formatDate(transaction.billDate))}
                    </td>

                    <td>
                        ${escapeHTML(
                            transaction.customerName || "Walk-in Customer"
                        )}
                    </td>

                    <td>
                        ${escapeHTML(transaction.paymentMethod || "-")}
                    </td>

                    <td>
                        ${money(transaction.total)}
                    </td>

                    <td>
                        ${money(transaction.amountPaid)}
                    </td>

                    <td>
                        ${money(transaction.dueAmount)}
                    </td>

                    <td>
                        <span class="status ${escapeHTML(status)}">
                            ${escapeHTML(status.toUpperCase())}
                        </span>
                    </td>

                </tr>

            `;

        }).join("");

        message.textContent =
            `Showing ${transactions.length} of ${data.total} transactions`;

    } catch (error) {

        if (requestId !== latestRequest) return;

        console.error("Transaction loading error:", error);

        message.textContent =
            error.message || "Unable to load transactions.";

        container.innerHTML = `
            <tr>
                <td colspan="9" class="empty">
                    Failed to load transactions.
                </td>
            </tr>
        `;

    }

}


// ========================================
// BACK TO DASHBOARD
// ========================================

function goBack() {

    window.location.href = "owner-dashboard.html";

}


// ========================================
// INITIALIZE
// ========================================

if (token && userData?.role === "owner" && API_BASE_URL) {
    loadShopOptions();
    loadTransactions();
} else if (!API_BASE_URL) {
    message.textContent = "API configuration not found.";
}
