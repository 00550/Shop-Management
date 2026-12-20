const token = localStorage.getItem("token");
const shopId = localStorage.getItem("editShopId");
const API = window.APP_CONFIG.API_BASE_URL;
const message = document.getElementById("message");

if (!token) {
    window.location.href = "login.html";
}

if (!shopId) {
    window.location.href = "shops.html";
}

const fields = ["shopName", "shopAddress", "phone", "email", "gstNumber", "status"];

async function loadShop() {
    try {
        const response = await fetch(`${API}/api/shop/${shopId}`, {
            headers: { Authorization: `Bearer ${token}` }
        });

        if (response.status === 401) {
            localStorage.clear();
            window.location.href = "login.html";
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            message.textContent = data.message || "Could not load shop";
            return;
        }

        fields.forEach((id) => {
            document.getElementById(id).value = data.shop[id] || (id === "status" ? "active" : "");
        });
    } catch (error) {
        message.textContent = "Unable to connect to server.";
    }
}

document.getElementById("editShopForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const body = {};
    fields.forEach((id) => {
        body[id] = document.getElementById(id).value.trim();
    });

    try {
        const response = await fetch(`${API}/api/shop/${shopId}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(body)
        });

        const data = await response.json();

        if (!response.ok) {
            message.textContent = data.message || "Update failed";
            return;
        }

        message.textContent = "Shop updated successfully!";
        setTimeout(goBack, 800);
    } catch (error) {
        message.textContent = "Unable to connect to server.";
    }
});

function goBack() {
    localStorage.removeItem("editShopId");
    window.location.href = "shops.html";
}

loadShop();
