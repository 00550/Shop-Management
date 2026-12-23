
const token = localStorage.getItem("token");
const userData = localStorage.getItem("user");

const API_BASE_URL = window.APP_CONFIG?.API_BASE_URL;

const message = document.getElementById("message");

const monthSelect = document.getElementById("month");
const yearSelect = document.getElementById("year");

const shopReports = document.getElementById("shopReports");

// ========================================
// AUTHENTICATION
// ========================================

if (!token) {
    window.location.replace("login.html");
}

let user = null;

try {
    user = JSON.parse(userData || "null");
} catch (error) {
    user = null;
}

if (!user || user.role !== "owner") {
    alert("Access denied. Owner account required.");
    window.location.replace("login.html");
}

if (!API_BASE_URL) {
    message.textContent = "API configuration not found.";
}

// ========================================
// INITIALIZE FILTERS
// ========================================

const now = new Date();

monthSelect.value = String(now.getMonth() + 1);

for (let year = now.getFullYear(); year >= 2020; year--) {

    const option = document.createElement("option");

    option.value = year;
    option.textContent = year;

    yearSelect.appendChild(option);
}

yearSelect.value = String(now.getFullYear());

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

function formatDate(date) {

    if (!date) return "-";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "-";
    }

    return parsedDate.toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });

}

function getMonthName(month) {

    return monthSelect.options[monthSelect.selectedIndex].text;

}

function getCustomerName(transaction) {

    return transaction.customerName ||
        transaction.customer?.name ||
        "Walk-in Customer";

}

function getTransactionDate(transaction) {

    return transaction.billDate ||
        transaction.createdAt ||
        transaction.date;

}

// ========================================
// GENERATE MONTHLY REPORT
// ========================================

async function loadMonthlyReport() {

    const month = Number(monthSelect.value);
    const year = Number(yearSelect.value);

    message.textContent = "Generating report...";

    document.getElementById("loadBtn").disabled = true;

    shopReports.innerHTML = "";

    try {

        // IMPORTANT: ALL SHOPS
        const url =
            `${API_BASE_URL}/api/transactions/monthly-report` +
            `?shopId=all&year=${year}&month=${month}`;

        const response = await fetch(url, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Failed to generate report"
            );
        }

        // Supports the existing controller response format
        const report = data.report || data;

        displayReport(report);

        message.textContent = "";

    } catch (error) {

        console.error("Monthly report error:", error);

        message.textContent =
            error.message || "Unable to connect to server.";

    } finally {

        document.getElementById("loadBtn").disabled = false;

    }

}

// ========================================
// DISPLAY OVERALL REPORT
// ========================================

function displayReport(report) {

    const shops = report.shops || [];

    const overallActive = report.summary?.active || {};

    const overallVoided = report.summary?.voided || {};

    // ====================================
    // REPORT HEADING
    // ====================================

    document.getElementById("reportPeriod").textContent =
        `${getMonthName(report.month)} ${report.year}`;

    document.getElementById("shopInfo").textContent =
        `All Shops | ${shops.length} shop(s)`;

    document.getElementById("generatedDate").textContent =
        `Generated on: ${formatDate(new Date())}`;

    // ====================================
    // OVERALL SUMMARY
    // ====================================

    document.getElementById("shopCount").textContent =
        report.shopCount ?? shops.length;

    document.getElementById("activeCount").textContent =
        overallActive.count || 0;

    document.getElementById("totalSales").textContent =
        money(overallActive.totalSales);

    document.getElementById("totalPaid").textContent =
        money(overallActive.totalPaid);

    document.getElementById("totalDue").textContent =
        money(overallActive.totalDue);

    document.getElementById("voidCount").textContent =
        overallVoided.count || 0;

    document.getElementById("voidAmount").textContent =
        money(overallVoided.totalAmount);

    // ====================================
    // INDIVIDUAL SHOP REPORTS
    // ====================================

    if (shops.length === 0) {

        shopReports.innerHTML = `
            <section class="report-section">
                <p class="empty-row">
                    No shops or transactions found for this month.
                </p>
            </section>
        `;

        return;
    }

    shopReports.innerHTML = shops.map((shopReport, index) => {

        const shop = shopReport.shop || {};

        const summary = shopReport.summary || {};

        const active = summary.active || {};

        const voided = summary.voided || {};

        const transactions = shopReport.transactions || [];

        const activeTransactions = transactions.filter(
            transaction => transaction.status === "active"
        );

        const voidedTransactions = transactions.filter(
            transaction => transaction.status === "void"
        );

        return `

            <section class="report-section shop-report">

                <!-- SHOP INFORMATION -->

                <div class="shop-heading">

                    <h2>
                        ${index + 1}. ${escapeHTML(shop.shopName || "Unnamed Shop")}
                    </h2>

                    <p>
                        Address:
                        ${escapeHTML(shop.shopAddress || "-")}
                    </p>

                </div>


                <!-- SHOP SUMMARY -->

                <h3>Shop Business Summary</h3>

                <div class="shop-summary">

                    <div class="summary-card">
                        <span>Active Bills</span>
                        <strong>${Number(active.count || 0)}</strong>
                    </div>

                    <div class="summary-card">
                        <span>Total Sales</span>
                        <strong>${money(active.totalSales)}</strong>
                    </div>

                    <div class="summary-card">
                        <span>Amount Paid</span>
                        <strong>${money(active.totalPaid)}</strong>
                    </div>

                    <div class="summary-card">
                        <span>Outstanding Due</span>
                        <strong>${money(active.totalDue)}</strong>
                    </div>

                </div>


                <!-- ACTIVE TRANSACTIONS -->

                <h3>Active Transactions</h3>

                <div class="table-wrapper">

                    <table>

                        <thead>
                            <tr>
                                <th>Invoice</th>
                                <th>Date</th>
                                <th>Customer</th>
                                <th>Payment</th>
                                <th>Total</th>
                                <th>Paid</th>
                                <th>Due</th>
                            </tr>
                        </thead>

                        <tbody>

                            ${
                                activeTransactions.length === 0

                                ? `
                                    <tr>
                                        <td colspan="7" class="empty-row">
                                            No active transactions.
                                        </td>
                                    </tr>
                                `

                                : activeTransactions.map(transaction => `

                                    <tr>

                                        <td>
                                            ${escapeHTML(transaction.invoiceNumber)}
                                        </td>

                                        <td>
                                            ${escapeHTML(formatDate(getTransactionDate(transaction)))}
                                        </td>

                                        <td>
                                            ${escapeHTML(getCustomerName(transaction))}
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

                                    </tr>

                                `).join("")
                            }

                        </tbody>

                    </table>

                </div>


                <!-- VOIDED SUMMARY -->

                <h3>Voided Transactions</h3>

                <div class="void-summary">

                    <span>
                        Voided Bills:
                        <strong>${Number(voided.count || 0)}</strong>
                    </span>

                    <span>
                        Voided Bill Value:
                        <strong>${money(voided.totalAmount)}</strong>
                    </span>

                </div>


                <!-- VOIDED TRANSACTIONS -->

                <div class="table-wrapper">

                    <table>

                        <thead>
                            <tr>
                                <th>Invoice</th>
                                <th>Date</th>
                                <th>Customer</th>
                                <th>Payment</th>
                                <th>Amount</th>
                                <th>Void Reason</th>
                            </tr>
                        </thead>

                        <tbody>

                            ${
                                voidedTransactions.length === 0

                                ? `
                                    <tr>
                                        <td colspan="6" class="empty-row">
                                            No voided transactions.
                                        </td>
                                    </tr>
                                `

                                : voidedTransactions.map(transaction => `

                                    <tr>

                                        <td>
                                            ${escapeHTML(transaction.invoiceNumber)}
                                        </td>

                                        <td>
                                            ${escapeHTML(formatDate(getTransactionDate(transaction)))}
                                        </td>

                                        <td>
                                            ${escapeHTML(getCustomerName(transaction))}
                                        </td>

                                        <td>
                                            ${escapeHTML(transaction.paymentMethod || "-")}
                                        </td>

                                        <td>
                                            ${money(transaction.total)}
                                        </td>

                                        <td>
                                            ${escapeHTML(transaction.voidReason || "-")}
                                        </td>

                                    </tr>

                                `).join("")
                            }

                        </tbody>

                    </table>

                </div>

            </section>

        `;

    }).join("");

}

// ========================================
// BUTTON EVENTS
// ========================================

document.getElementById("loadBtn").addEventListener(
    "click",
    loadMonthlyReport
);

document.getElementById("printBtn").addEventListener(
    "click",
    () => window.print()
);

document.getElementById("backBtn").addEventListener(
    "click",
    () => {
        window.location.href = "owner-dashboard.html";
    }
);

// ========================================
// INITIAL LOAD
// ========================================

if (token && user?.role === "owner" && API_BASE_URL) {
    loadMonthlyReport();
}
