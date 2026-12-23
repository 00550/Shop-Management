const token = localStorage.getItem("token");
const shopId = localStorage.getItem("selectedShopId");

let shop = null;
let products = [];


// =====================================================
// AUTH CHECK
// =====================================================

if (!token) {
    window.location.href = "login.html";
}

if (!shopId) {
    alert("Please select a shop first.");
    window.location.href = "shops.html";
}


// =====================================================
// ELEMENTS
// =====================================================

const itemsBody =
    document.getElementById("itemsBody");

const discountInput =
    document.getElementById("discount");

const gstType =
    document.getElementById("gstType");

const gstRateInput =
    document.getElementById("gstRate");

const paymentMethod =
    document.getElementById("paymentMethod");

const billDateTimeInput =
    document.getElementById("billDateTime");


// =====================================================
// DATE/TIME HELPERS (INDIA STANDARD TIME)
// =====================================================

function getCurrentISTDateTimeInputValue() {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
    }).formatToParts(new Date());

    const values = {};

    parts.forEach((part) => {
        if (part.type !== "literal") {
            values[part.type] = part.value;
        }
    });

    return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`;
}

function setDefaultBillDateTime() {
    if (!billDateTimeInput) {
        console.error('Missing input with id="billDateTime" in billing.html');
        return;
    }

    if (!billDateTimeInput.value) {
        billDateTimeInput.value = getCurrentISTDateTimeInputValue();
    }
}

function formatBillDateTime(value) {
    if (!value) return "-";

    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);

    if (match) {
        const [, year, month, day, hour, minute] = match;

        const date = new Date(Date.UTC(
            Number(year),
            Number(month) - 1,
            Number(day),
            Number(hour),
            Number(minute)
        ));

        return new Intl.DateTimeFormat("en-IN", {
            timeZone: "UTC",
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        }).format(date) + " " +
        new Intl.DateTimeFormat("en-IN", {
            timeZone: "UTC",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h12"
        }).format(date);
    }

    return "-";
}


// =====================================================
// LOAD SHOP
// =====================================================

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
            alert(data.message || "Unable to load shop");
            window.location.href = "shops.html";
            return;
        }

        shop = data.shop;

        document.getElementById("shopName").textContent =
            shop.shopName;

        document.getElementById("shopDetails").textContent =
            `${shop.shopAddress} | ${
                shop.phone || "No phone"
            } | GSTIN: ${
                shop.gstNumber || "Not provided"
            }`;

        document.getElementById("upiIdDisplay").textContent =
            shop.upiId
                ? `UPI ID: ${shop.upiId}`
                : "UPI ID not configured";

        updateQRCode();

    } catch (error) {
        console.error(error);
        alert("Unable to connect to server.");
    }
}


// =====================================================
// LOAD PRODUCTS FROM SELECTED SHOP
// =====================================================

async function loadProducts() {
    const message = document.getElementById("message");

    try {
        const response = await fetch(
            `${window.APP_CONFIG.API_BASE_URL}/api/products?shopId=${encodeURIComponent(shopId)}`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load products.");
        }

        products = Array.isArray(data.products) ? data.products : [];

        itemsBody.innerHTML = "";

        if (products.length === 0) {
            message.textContent =
                "No products found. Add products to this shop first.";
            return;
        }

        message.textContent = "";
        addItem();

    } catch (error) {
        console.error("Product loading error:", error);

        message.textContent =
            error.message || "Unable to load products.";
    }
}// =====================================================
// ADD ITEM
// =====================================================

function addItem() {

    if (products.length === 0) {
        document.getElementById("message").textContent =
            "No products are available in this shop. Add products first.";
        return;
    }

    const row = document.createElement("tr");

    const options = products.map(product => `
        <option value="${escapeHtml(product._id)}">
            ${escapeHtml(product.name)} (Stock: ${Number(product.stock) || 0})
        </option>
    `).join("");

    row.innerHTML = `
        <td>
            <select class="item-input product-select" required>
                <option value="">Select product</option>
                ${options}
            </select>
        </td>
        <td>
            <input type="number" class="qty-input quantity" min="1" step="1" value="1">
        </td>
        <td>
            <input type="number" class="price-input price" min="0" step="0.01" value="0" readonly>
        </td>
        <td><span class="amount">₹0.00</span></td>
        <td>
            <button type="button" class="remove-btn" onclick="removeItem(this)">×</button>
        </td>
    `;

    itemsBody.appendChild(row);

    const productSelect = row.querySelector(".product-select");
    const quantityInput = row.querySelector(".quantity");
    const priceInput = row.querySelector(".price");

    productSelect.addEventListener("change", () => {
        const selectedId = productSelect.value;

        const alreadySelected = [...itemsBody.querySelectorAll(".product-select")]
            .some(select => select !== productSelect && select.value === selectedId && selectedId);

        if (alreadySelected) {
            alert("This product is already added. Change its quantity in the existing row.");
            productSelect.value = "";
            priceInput.value = "0";
            calculateBill();
            return;
        }

        const product = products.find(item => item._id === selectedId);

        priceInput.value = product ? Number(product.price).toFixed(2) : "0";
        quantityInput.max = product ? Number(product.stock) : "";
        quantityInput.value = "1";

        calculateBill();
    });

    quantityInput.addEventListener("input", calculateBill);

    // Select the first product automatically when a row is created.
    if (products.length > 0) {
        productSelect.value = products[0]._id;
        productSelect.dispatchEvent(new Event("change"));
    }

    calculateBill();
}


// =====================================================
// REMOVE ITEM
// =====================================================

function removeItem(button) {
    button.closest("tr").remove();
    calculateBill();
}


// =====================================================
// CALCULATE BILL
// =====================================================

function calculateBill() {

    let subtotal = 0;

    const rows = itemsBody.querySelectorAll("tr");

    rows.forEach(row => {

        const quantity =
            Number(row.querySelector(".quantity").value) || 0;

        const price =
            Number(row.querySelector(".price").value) || 0;

        const amount = quantity * price;

        subtotal += amount;

        row.querySelector(".amount").textContent =
            formatCurrency(amount);
    });


    // DISCOUNT

    let discount = Number(discountInput.value) || 0;

    discount = Math.min(Math.max(discount, 0), 100);

    const discountAmount = subtotal * discount / 100;

    const taxableAmount = subtotal - discountAmount;


    // GST

    const gstRate = Number(gstRateInput.value) || 0;

    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    const totalGst = taxableAmount * gstRate / 100;

    if (gstType.value === "local") {
        cgst = totalGst / 2;
        sgst = totalGst / 2;
    } else {
        igst = totalGst;
    }

    const grandTotal = taxableAmount + totalGst;


    // UPDATE SUMMARY

    document.getElementById("subtotal").textContent =
        formatCurrency(subtotal);

    document.getElementById("discountAmount").textContent =
        formatCurrency(discountAmount);

    document.getElementById("taxableAmount").textContent =
        formatCurrency(taxableAmount);

    document.getElementById("cgstAmount").textContent =
        formatCurrency(cgst);

    document.getElementById("sgstAmount").textContent =
        formatCurrency(sgst);

    document.getElementById("igstAmount").textContent =
        formatCurrency(igst);

    document.getElementById("totalGst").textContent =
        formatCurrency(totalGst);

    document.getElementById("grandTotal").textContent =
        formatCurrency(grandTotal);


    // GST ROW VISIBILITY

    document.getElementById("cgstRow").style.display =
        gstType.value === "local" ? "" : "none";

    document.getElementById("sgstRow").style.display =
        gstType.value === "local" ? "" : "none";

    document.getElementById("igstRow").style.display =
        gstType.value === "interstate" ? "" : "none";


    // GST RATE LABELS

    document.getElementById("cgstRateLabel").textContent =
        `${gstRate / 2}%`;

    document.getElementById("sgstRateLabel").textContent =
        `${gstRate / 2}%`;

    document.getElementById("igstRateLabel").textContent =
        `${gstRate}%`;
}
// =====================================================
// PAYMENT METHOD
// =====================================================

paymentMethod.addEventListener(
    "change",
    updateQRCode
);

// Amount Paid is only needed for credit bills
paymentMethod.addEventListener("change", () => {
    document.getElementById("amountPaidGroup").style.display =
        paymentMethod.value === "credit" ? "" : "none";
});


function updateQRCode() {

    const upiSection =
        document.getElementById("upiSection");

    if (paymentMethod.value !== "upi") {
        upiSection.classList.add("hidden");
        return;
    }

    upiSection.classList.remove("hidden");

    generateQRCode();
}


// =====================================================
// QR CODE
// =====================================================

function generateQRCode() {

    const qr =
        document.getElementById("qrcode");

    qr.innerHTML = "";

    if (!shop || !shop.upiId) {
        qr.innerHTML = `
            <p>
                UPI ID is not configured
                for this shop.
            </p>
        `;
        return;
    }

    const calculation = calculateBill();

    const amount =
        calculation.grandTotal.toFixed(2);

    const upiUrl =
        `upi://pay?pa=${encodeURIComponent(shop.upiId)}` +
        `&pn=${encodeURIComponent(shop.shopName)}` +
        `&am=${amount}&cu=INR`;

    new QRCode(qr, {
        text: upiUrl,
        width: 180,
        height: 180
    });
}


// =====================================================
// SAVE BILL
// =====================================================

async function saveBill() {

    const message =
        document.getElementById("message");

    message.textContent = "";

    if (!billDateTimeInput.value) {
        message.textContent = "Please select bill date and time.";
        return;
    }

    const rows =
        [...itemsBody.querySelectorAll("tr")];

    if (rows.length === 0) {
        message.textContent = "Please add at least one product.";
        return;
    }

    const items = [];

    for (const row of rows) {

        const productId =
            row.querySelector(".product-select").value;

        const quantity =
            Number(row.querySelector(".quantity").value);

        const product =
            products.find(item => item._id === productId);

        if (!productId || !product) {
            message.textContent = "Please select a valid product in every row.";
            return;
        }

        if (!Number.isInteger(quantity) || quantity < 1) {
            message.textContent = "Quantity must be a positive whole number.";
            return;
        }

        if (quantity > Number(product.stock)) {
            message.textContent =
                `Insufficient stock for ${product.name}. Available: ${product.stock}`;
            return;
        }

        items.push({
            productId,
            quantity
        });
    }

    const calculation = calculateBill();

    const payload = {
        shopId,
        billDate: billDateTimeInput.value,
        customerName:
            document.getElementById("customerName").value.trim(),
        customerPhone:
            document.getElementById("customerPhone").value.trim(),
        items,
        discount:
            Number(discountInput.value) || 0,
        gstRate:
            Number(gstRateInput.value) || 0,
        taxType:
            gstType.value === "local" ? "intra" : "inter",
        paymentMethod: paymentMethod.value,
        // The server treats other payment methods as fully paid
        amountPaid:
            paymentMethod.value === "credit"
                ? Number(document.getElementById("amountPaid").value) || 0
                : undefined
    };

    try {

        message.textContent = "Saving bill...";

        const response = await fetch(
            `${window.APP_CONFIG.API_BASE_URL}/api/transactions`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Unable to save bill."
            );
        }

        message.textContent = "Bill saved successfully.";

        const transaction =
            data.transaction || data;

        preparePrintBill(transaction);

        await loadProducts();

    } catch (error) {

        console.error("Save bill error:", error);

        message.textContent =
            error.message || "Unable to save bill.";
    }
}
// =====================================================
// PREPARE PRINT BILL
// =====================================================

function preparePrintBill(transaction) {

    document.getElementById("printShopName").textContent =
        shop.shopName;

    document.getElementById("printShopAddress").textContent =
        shop.shopAddress;

    document.getElementById("printShopPhone").textContent =
        shop.phone ? `Phone: ${shop.phone}` : "";

    document.getElementById("printShopGST").textContent =
        shop.gstNumber ? `GSTIN: ${shop.gstNumber}` : "";

    document.getElementById("printCustomer").textContent =
        transaction.customerName || "Walk-in Customer";

    document.getElementById("printCustomerPhone").textContent =
        transaction.customerPhone || "-";


    // Use the bill date saved in MongoDB.
    const savedBillDate = transaction.billDate
        ? new Date(transaction.billDate)
        : null;

    document.getElementById("printDate").textContent =
        savedBillDate
            ? new Intl.DateTimeFormat("en-IN", {
                timeZone: "Asia/Kolkata",
                dateStyle: "medium"
            }).format(savedBillDate)
            : "-";

    document.getElementById("printTime").textContent =
        savedBillDate
            ? new Intl.DateTimeFormat("en-IN", {
                timeZone: "Asia/Kolkata",
                timeStyle: "short"
            }).format(savedBillDate)
            : "-";


    const printItems = document.getElementById("printItems");
    printItems.innerHTML = "";

    (transaction.items || []).forEach((item, index) => {

        const row = document.createElement("tr");

        const values = [
            index + 1,
            item.productName || "-",
            item.quantity || 0,
            formatCurrency(item.price),
            formatCurrency(item.total)
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        printItems.appendChild(row);
    });


    document.getElementById("printSubtotal").textContent =
        formatCurrency(transaction.subtotal);

    document.getElementById("printDiscount").textContent =
        `${transaction.discount || 0}%`;

    document.getElementById("printCgst").textContent =
        formatCurrency(transaction.cgstAmount);

    document.getElementById("printSgst").textContent =
        formatCurrency(transaction.sgstAmount);

    document.getElementById("printIgst").textContent =
        formatCurrency(transaction.igstAmount);

    document.getElementById("printTotal").textContent =
        formatCurrency(transaction.total);

    document.getElementById("printPayment").textContent =
        (transaction.paymentMethod || "").toUpperCase();
}


// =====================================================
// PRINT CURRENT BILL
// =====================================================

function printBill() {

    if (!shop) {
        alert("Shop information is still loading.");
        return;
    }

    prepareCurrentPrintBill();
    window.print();
}


// =====================================================
// PREPARE CURRENT BILL FOR PRINT
// =====================================================

function prepareCurrentPrintBill() {

    const calculation = calculateBill();

    const customerName =
        document.getElementById("customerName").value.trim()
        || "Walk-in Customer";

    const customerPhone =
        document.getElementById("customerPhone").value.trim();

    document.getElementById("printShopName").textContent =
        shop.shopName;

    document.getElementById("printShopAddress").textContent =
        shop.shopAddress;

    document.getElementById("printShopPhone").textContent =
        shop.phone ? `Phone: ${shop.phone}` : "";

    document.getElementById("printShopGST").textContent =
        shop.gstNumber ? `GSTIN: ${shop.gstNumber}` : "";

    document.getElementById("printCustomer").textContent =
        customerName;

    document.getElementById("printCustomerPhone").textContent =
        customerPhone || "-";


    // Display the selected date and time, not the current time.
    const selectedDateTime = billDateTimeInput.value;
    const [selectedDate = "", selectedTime = ""] =
        selectedDateTime.split("T");

    const [year, month, day] =
        selectedDate.split("-").map(Number);

    const dateObject = new Date(Date.UTC(year, month - 1, day));

    document.getElementById("printDate").textContent =
        !Number.isNaN(dateObject.getTime())
            ? new Intl.DateTimeFormat("en-IN", {
                timeZone: "UTC",
                day: "2-digit",
                month: "short",
                year: "numeric"
            }).format(dateObject)
            : "-";

    document.getElementById("printTime").textContent =
        selectedTime || "-";


    const printItems = document.getElementById("printItems");
    printItems.innerHTML = "";

    const rows = itemsBody.querySelectorAll("tr");

    rows.forEach((row, index) => {

        const productId =
            row.querySelector(".product-select").value;

        const product =
            products.find(item => item._id === productId);

        const quantity =
            Number(row.querySelector(".quantity").value) || 0;

        const price =
            Number(row.querySelector(".price").value) || 0;

        const total = quantity * price;

        const printRow = document.createElement("tr");

        [
            index + 1,
            product ? product.name : "-",
            quantity,
            formatCurrency(price),
            formatCurrency(total)
        ].forEach(value => {

            const cell = document.createElement("td");
            cell.textContent = value;
            printRow.appendChild(cell);

        });

        printItems.appendChild(printRow);
    });


    document.getElementById("printSubtotal").textContent =
        formatCurrency(calculation.subtotal);

    document.getElementById("printDiscount").textContent =
        `${calculation.discount}%`;

    document.getElementById("printCgst").textContent =
        formatCurrency(calculation.cgstAmount);

    document.getElementById("printSgst").textContent =
        formatCurrency(calculation.sgstAmount);

    document.getElementById("printIgst").textContent =
        formatCurrency(calculation.igstAmount);

    document.getElementById("printTotal").textContent =
        formatCurrency(calculation.grandTotal);

    document.getElementById("printPayment").textContent =
        paymentMethod.value.toUpperCase();
}
function calculateBill() {

    let subtotal = 0;

    const rows = itemsBody.querySelectorAll("tr");

    rows.forEach(row => {

        const quantity =
            Number(row.querySelector(".quantity").value) || 0;

        const price =
            Number(row.querySelector(".price").value) || 0;

        const amount = quantity * price;

        subtotal += amount;

        row.querySelector(".amount").textContent =
            formatCurrency(amount);
    });


    // DISCOUNT

    let discount = Number(discountInput.value) || 0;

    discount = Math.min(Math.max(discount, 0), 100);

    const discountAmount = subtotal * discount / 100;

    const taxableAmount = Math.max(subtotal - discountAmount, 0);


    // GST

    let gstRate = Number(gstRateInput.value) || 0;

    gstRate = Math.max(gstRate, 0);

    let cgstRate = 0;
    let sgstRate = 0;
    let igstRate = 0;

    if (gstType.value === "local") {

        cgstRate = gstRate / 2;
        sgstRate = gstRate / 2;

        document.getElementById("cgstRow").classList.remove("hidden");
        document.getElementById("sgstRow").classList.remove("hidden");
        document.getElementById("igstRow").classList.add("hidden");

    } else {

        igstRate = gstRate;

        document.getElementById("cgstRow").classList.add("hidden");
        document.getElementById("sgstRow").classList.add("hidden");
        document.getElementById("igstRow").classList.remove("hidden");

    }


    // TAX AMOUNTS

    const cgstAmount = taxableAmount * cgstRate / 100;
    const sgstAmount = taxableAmount * sgstRate / 100;
    const igstAmount = taxableAmount * igstRate / 100;

    const totalGst = cgstAmount + sgstAmount + igstAmount;

    const grandTotal = taxableAmount + totalGst;


    // DISPLAY TOTALS

    document.getElementById("subtotal").textContent =
        formatCurrency(subtotal);

    document.getElementById("discountAmount").textContent =
        formatCurrency(discountAmount);

    document.getElementById("taxableAmount").textContent =
        formatCurrency(taxableAmount);

    document.getElementById("cgstRateLabel").textContent =
        `${cgstRate.toFixed(2)}%`;

    document.getElementById("sgstRateLabel").textContent =
        `${sgstRate.toFixed(2)}%`;

    document.getElementById("igstRateLabel").textContent =
        `${igstRate.toFixed(2)}%`;

    document.getElementById("cgstAmount").textContent =
        formatCurrency(cgstAmount);

    document.getElementById("sgstAmount").textContent =
        formatCurrency(sgstAmount);

    document.getElementById("igstAmount").textContent =
        formatCurrency(igstAmount);

    document.getElementById("totalGst").textContent =
        formatCurrency(totalGst);

    document.getElementById("grandTotal").textContent =
        formatCurrency(grandTotal);


    // RETURN VALUES FOR SAVE, PRINT AND QR CODE

    return {
        subtotal,
        discount,
        discountAmount,
        taxableAmount,
        gstRate,
        cgstRate,
        sgstRate,
        igstRate,
        cgstAmount,
        sgstAmount,
        igstAmount,
        totalGst,
        grandTotal
    };
}
// =====================================================
// UTILITIES
// =====================================================

function formatCurrency(value) {

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(Number(value) || 0);

}


function escapeHtml(value) {

    const div = document.createElement("div");

    div.textContent = value || "";

    return div.innerHTML;

}


function goBack() {

    window.location.href = "shop-dashboard.html";

}

// =====================================================
// EVENTS
// =====================================================

discountInput.addEventListener("input", () => {

    calculateBill();

    if (paymentMethod.value === "upi") {
        generateQRCode();
    }

});


gstRateInput.addEventListener("input", () => {

    calculateBill();

    if (paymentMethod.value === "upi") {
        generateQRCode();
    }

});


gstType.addEventListener("change", () => {

    calculateBill();

    if (paymentMethod.value === "upi") {
        generateQRCode();
    }

});


// =====================================================
// INITIAL LOAD
// =====================================================

async function initializeBillingPage() {

    setDefaultBillDateTime();

    await loadShop();

    await loadProducts();

}

initializeBillingPage();