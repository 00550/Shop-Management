const token = localStorage.getItem("token");
const API = window.APP_CONFIG.API_BASE_URL;
const message = document.getElementById("message");

if (!token) {
    window.location.href = "login.html";
}

const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
};

function escapeHtml(value) {
    const div = document.createElement("div");
    div.textContent = value ?? "";
    return div.innerHTML;
}

async function api(path, options = {}) {
    const response = await fetch(`${API}${path}`, { headers, ...options });
    if (response.status === 401) {
        localStorage.clear();
        window.location.href = "login.html";
        throw new Error("Session expired");
    }
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.message || "Request failed");
    }
    return data;
}

async function loadShops() {
    const data = await api("/api/shop");
    const select = document.getElementById("shopId");
    select.innerHTML = '<option value="">Select shop</option>';
    (data.shops || []).forEach((shop) => {
        const option = document.createElement("option");
        option.value = shop._id;
        option.textContent = shop.shopName;
        select.appendChild(option);
    });
    const selected = localStorage.getItem("selectedShopId");
    if (selected) select.value = selected;
}

async function loadStaff() {
    const data = await api("/api/staff");
    const list = document.getElementById("staffList");
    list.innerHTML = "";

    (data.staff || []).forEach((member) => {
        const row = document.createElement("tr");
        const isActive = member.status === "active";
        row.className = isActive ? "" : "inactive";
        row.innerHTML = `
            <td>${escapeHtml(member.name)}</td>
            <td>${escapeHtml(member.username)}</td>
            <td>${escapeHtml(member.shopId && member.shopId.shopName)}</td>
            <td>${escapeHtml(member.status)}</td>
            <td>
                ${isActive ? `<button data-action="deactivate" data-id="${member._id}">Deactivate</button>` : ""}
                <button data-action="password" data-id="${member._id}">Reset password</button>
            </td>`;
        list.appendChild(row);
    });
}

document.getElementById("staffList").addEventListener("click", async (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const id = button.dataset.id;

    try {
        if (button.dataset.action === "deactivate") {
            if (!confirm("Deactivate this staff member?")) return;
            await api(`/api/staff/${id}/deactivate`, { method: "PATCH" });
            message.textContent = "Staff deactivated.";
        } else if (button.dataset.action === "password") {
            const password = prompt("New password (min 8 characters):");
            if (!password) return;
            await api(`/api/staff/${id}/password`, {
                method: "PATCH",
                body: JSON.stringify({ password })
            });
            message.textContent = "Password updated.";
        }
        await loadStaff();
    } catch (error) {
        message.textContent = error.message;
    }
});

document.getElementById("staffForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const body = {};
    ["name", "username", "email", "phone", "password", "shopId"].forEach((id) => {
        body[id] = document.getElementById(id).value.trim();
    });

    try {
        await api("/api/staff", { method: "POST", body: JSON.stringify(body) });
        message.textContent = "Staff added. They can log in with their username.";
        event.target.reset();
        await loadStaff();
    } catch (error) {
        message.textContent = error.message;
    }
});

function goBack() {
    window.location.href = "shop-dashboard.html";
}

(async () => {
    try {
        await loadShops();
        await loadStaff();
    } catch (error) {
        message.textContent = error.message;
    }
})();
