const token = localStorage.getItem("token");
const shopId = localStorage.getItem("selectedShopId");


// ========================================
// CHECK LOGIN
// ========================================

if (!token) {

    window.location.href = "login.html";

}


// ========================================
// CHECK SHOP
// ========================================

if (!shopId) {

    alert("Please select a shop first.");

    window.location.href = "shops.html";

}


// ========================================
// HELPERS AND PAGE STATE
// ========================================

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

let currentPage = 1;

const prevPage = document.getElementById("prevPage");
const nextPage = document.getElementById("nextPage");

prevPage.addEventListener("click", () => {
    currentPage -= 1;
    loadTransactions();
});

nextPage.addEventListener("click", () => {
    currentPage += 1;
    loadTransactions();
});


// ========================================
// LOAD SHOP
// ========================================

async function loadShop() {

    try {

        const response = await fetch(
            `${window.APP_CONFIG.API_BASE_URL}/api/shop/${shopId}`,
            {
                method: "GET",

                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );


        const data = await response.json();


        if (!response.ok) {

            document.getElementById(
                "message"
            ).textContent =
                data.message || "Unable to load shop";

            return;

        }


        document.getElementById(
            "shopInfo"
        ).textContent =
            `${data.shop.shopName} | ${data.shop.shopAddress}`;


    } catch (error) {

        console.error(error);

        document.getElementById(
            "message"
        ).textContent =
            "Unable to connect to server.";

    }

}


// ========================================
// LOAD TRANSACTIONS
// ========================================

async function loadTransactions() {

    const container =
        document.getElementById(
            "transactionsContainer"
        );

    const message =
        document.getElementById(
            "message"
        );


    prevPage.disabled = true;
    nextPage.disabled = true;

    try {

        const response = await fetch(
            `${window.APP_CONFIG.API_BASE_URL}/api/transactions?shopId=${encodeURIComponent(shopId)}&limit=50&page=${currentPage}`,
            {
                method: "GET",

                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );


        const data =
            await response.json();


        if (!response.ok) {

            message.textContent =
                data.message ||
                "Failed to load transactions";

            return;

        }


        document.getElementById("pageInfo").textContent =
            `Page ${data.page} of ${Math.max(data.pages, 1)}`;

        prevPage.disabled = data.page <= 1;
        nextPage.disabled = data.page >= data.pages;


        if (
            !data.transactions ||
            data.transactions.length === 0
        ) {

            container.innerHTML = `
                <div class="empty">
                    <h3>No transactions yet</h3>

                    <p>
                        Create your first bill
                        from the Billing section.
                    </p>
                </div>
            `;

            return;

        }


        container.innerHTML = "";


        data.transactions.forEach(
            (transaction) => {

                const bill =
                    document.createElement("div");

                bill.className = "bill";


                const date =
                    new Date(
                        transaction.billDate || transaction.createdAt
                    ).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        dateStyle: "medium",
                        timeStyle: "short"
                    });


                let itemsHTML = "";


                transaction.items.forEach(
                    (item) => {

                        itemsHTML += `
                            <li>
                                ${escapeHtml(item.productName)}
                                -
                                ${item.quantity}
                                × ₹${item.price}
                                =
                                ₹${item.total}
                            </li>
                        `;

                    }
                );


                bill.innerHTML = `

                    <h3>
                        ${escapeHtml(transaction.invoiceNumber)}
                    </h3>

                    <p>
                        <strong>Status:</strong>
                        ${transaction.status === "void" ? "VOID" : "Active"}
                    </p>

                    <p>
                        <strong>Date:</strong>
                        ${date}
                    </p>

                    <p>
                        <strong>Customer:</strong>
                        ${escapeHtml(transaction.customerName || "Walk-in Customer")}
                    </p>

                    <p>
                        <strong>Phone:</strong>
                        ${escapeHtml(transaction.customerPhone || "Not provided")}
                    </p>

                    <p>
                        <strong>Payment:</strong>
                        ${escapeHtml(transaction.paymentMethod)}
                    </p>

                    <h4>Items</h4>

                    <ul>
                        ${itemsHTML}
                    </ul>

                    <p>
                        <strong>Subtotal:</strong>
                        ₹${Number(
                            transaction.subtotal
                        ).toFixed(2)}
                    </p>

                    <p>
                        <strong>Discount:</strong>
                        ${Number(transaction.discount || 0)}%
                    </p>

                    <p>
                        <strong>GST:</strong>
                        ₹${Number(
                            transaction.gst || 0
                        ).toFixed(2)}
                    </p>

                    <p class="total">
                        Total:
                        ₹${Number(
                            transaction.total
                        ).toFixed(2)}
                    </p>

                    <p>
                        <strong>Paid:</strong>
                        ₹${Number(transaction.amountPaid || 0).toFixed(2)}
                    </p>

                    <p>
                        <strong>Due:</strong>
                        ₹${Number(transaction.dueAmount || 0).toFixed(2)}
                    </p>

                `;


                container.appendChild(bill);

            }
        );


    } catch (error) {

        console.error(error);

        message.textContent =
            "Unable to connect to server.";

    }

}


// ========================================
// BACK TO SHOP
// ========================================

function goBack() {

    window.location.href =
        "shop-dashboard.html";

}


// ========================================
// LOAD PAGE
// ========================================

loadShop();
loadTransactions();