
const API_URL = "http://localhost:5000/api/transactions";

// =====================================================
// PUT YOUR REAL VALUES HERE
// =====================================================

const TOKEN = "YOUR_OWNER_JWT_TOKEN";
const SHOP_ID = "YOUR_SHOP_ID";
const PRODUCT_ID = "YOUR_PRODUCT_ID";

// =====================================================
// BILL REQUEST
// =====================================================

const createBill = async () => {
    const response = await fetch(API_URL, {
        method: "POST",

        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${TOKEN}`
        },

        body: JSON.stringify({
            shopId: SHOP_ID,

            customerName: "Parallel Test",

            items: [
                {
                    productId: PRODUCT_ID,
                    quantity: 1
                }
            ],

            discount: 0,

            gstRate: 18,

            taxType: "intra",

            paymentMethod: "cash"
        })
    });

    const data = await response.json();

    return {
        status: response.status,
        data
    };
};

// =====================================================
// SEND TWO REQUESTS AT THE SAME TIME
// =====================================================

const runTest = async () => {
    const results = await Promise.all([
        createBill(),
        createBill()
    ]);

    console.log(
        JSON.stringify(
            results,
            null,
            2
        )
    );
};

runTest().catch((error) => {
    console.error(error);
});
