
const API_BASE = "http://127.0.0.1:8000";

let products = JSON.parse(localStorage.getItem("stockpilot_products") || "[]");
let orders = [];
let currentPage = "dashboard";

const $ = (id) => document.getElementById(id);

function saveProducts() {
    localStorage.setItem("stockpilot_products", JSON.stringify(products));
}

function formatCurrency(value) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(value);
}

function getStockStatus(quantity) {
    return quantity <= 5 ? "Low stock" : "In stock";
}

function renderDashboard() {
    $("total-products").textContent = products.length;
    $("total-orders").textContent = orders.length;

    const value = products.reduce(
        (total, product) => total + product.quantity * product.price, 0
    );

    $("inventory-value").textContent = formatCurrency(value);

    const lowStock = products.filter(product => product.quantity <= 5).length;
    $("low-stock").textContent = lowStock;

    renderProducts();
    renderSnapshot();
}

function renderProducts() {
    const table = $("product-table");

    if (products.length === 0) {
        table.innerHTML = `
            <tr class="empty-row">
                <td colspan="5">No products added yet. Add your first product.</td>
            </tr>`;
        return;
    }

    table.innerHTML = products.slice(-6).reverse().map(product => `
        <tr>
            <td>
                <div class="product-name">${escapeHTML(product.name)}</div>
                <div class="product-category">${escapeHTML(product.category || "General")}</div>
            </td>
            <td>${escapeHTML(product.sku)}</td>
            <td>${product.quantity}</td>
            <td>${formatCurrency(product.price)}</td>
            <td>
                <span class="stock-badge ${product.quantity <= 5 ? "low" : ""}">
                    ${getStockStatus(product.quantity)}
                </span>
            </td>
        </tr>
    `).join("");
}

function renderSnapshot() {
    const snapshot = $("snapshot");

    if (!products.length) {
        snapshot.innerHTML = `
            <div class="snapshot-empty">
                Your inventory snapshot will appear here after adding products.
            </div>`;
        return;
    }

    const total = products.reduce((sum, p) => sum + p.quantity, 0);
    const low = products.filter(p => p.quantity <= 5)
        .reduce((sum, p) => sum + p.quantity, 0);
    const healthy = total - low;

    snapshot.innerHTML = `
        <div style="width:100%">
            <div class="snapshot-label">
                <span>Healthy stock</span><strong>${healthy} units</strong>
            </div>
            <div class="snapshot-bar">
                <span style="width:${total ? healthy / total * 100 : 0}%"></span>
            </div>
            <div class="snapshot-label">
                <span>Low stock</span><strong>${low} units</strong>
            </div>
            <div class="snapshot-bar">
                <span style="width:${total ? low / total * 100 : 0}%;background:#c48b48"></span>
            </div>
            <div class="snapshot-label">
                <span>Total stock</span><strong>${total} units</strong>
            </div>
        </div>`;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function openModal() {
    $("modal").classList.add("show");
}

function closeModal() {
    $("modal").classList.remove("show");
    $("product-form").reset();
}

$("add-button").addEventListener("click", openModal);
$("close-modal").addEventListener("click", closeModal);
$("cancel-modal").addEventListener("click", closeModal);

$("modal").addEventListener("click", event => {
    if (event.target === $("modal")) closeModal();
});

$("product-form").addEventListener("submit", event => {
    event.preventDefault();

    const formData = new FormData(event.target);

    const product = {
        id: Date.now(),
        name: formData.get("name").trim(),
        sku: formData.get("sku").trim(),
        category: formData.get("category").trim() || "General",
        quantity: Number(formData.get("quantity")),
        price: Number(formData.get("price"))
    };

    if (products.some(p => p.sku.toLowerCase() === product.sku.toLowerCase())) {
        alert("This SKU already exists. Please use a different SKU.");
        return;
    }

    products.push(product);
    saveProducts();
    renderDashboard();
    closeModal();
    alert("Product added successfully!");
});

function navigate(page) {
    currentPage = page;

    document.querySelectorAll(".nav-item").forEach(button => {
        button.classList.toggle("active", button.dataset.page === page);
    });

    const titles = {
        dashboard: "Dashboard",
        products: "Products",
        orders: "Orders",
        customers: "Customers",
        suppliers: "Suppliers",
        warehouses: "Warehouses",
        reports: "Reports",
        settings: "Settings"
    };

    $("breadcrumb").textContent = titles[page] || "Dashboard";
    $("page-title").textContent = titles[page] || "Dashboard";

    const subtitles = {
        dashboard: "Here's what's happening with your inventory today.",
        products: "Manage your products and stock levels.",
        orders: "Track and manage customer orders.",
        customers: "Manage your customer information.",
        suppliers: "Keep track of your suppliers.",
        warehouses: "Manage your storage locations.",
        reports: "Review your inventory performance.",
        settings: "Manage your system preferences."
    };

    $("page-subtitle").textContent = subtitles[page] || "";
    
    if (page === "products") {
        $("product-table").scrollIntoView({ behavior: "smooth", block: "center" });
    }
}

document.querySelectorAll(".nav-item").forEach(button => {
    button.addEventListener("click", () => navigate(button.dataset.page));
});

document.querySelectorAll("[data-goto]").forEach(button => {
    button.addEventListener("click", () => navigate(button.dataset.goto));
});

document.querySelectorAll("[data-action]").forEach(button => {
    button.addEventListener("click", () => {
        const action = button.dataset.action;

        if (action === "product") {
            openModal();
        } else {
            alert("This module will be connected to the backend in the next integration step.");
        }
    });
});

async function checkBackend() {
    try {
        const response = await fetch(`${API_BASE}/`);

        if (!response.ok) throw new Error("Backend unavailable");

        console.log("StockPilot backend is online.");
    } catch (error) {
        console.warn("Backend connection not verified. Start FastAPI to connect.");
    }
}

renderDashboard();
checkBackend();
