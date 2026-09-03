const API_URL = "http://localhost:8000/api/v1";


let token = localStorage.getItem("token");
let currentUser = null;


function showToast(message, duration = 3000) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.remove("hidden");
    setTimeout(() => toast.classList.add("hidden"), duration);
}

function showSection(sectionName) {
    document.querySelectorAll(".section").forEach(s => s.classList.add("hidden"));
    
    if (sectionName === "auth") {
        document.getElementById("auth-section").classList.remove("hidden");
    } else if (sectionName === "products") {
        document.getElementById("products-section").classList.remove("hidden");
        loadProducts();
    } else if (sectionName === "cart") {
        if (!token) {
            showToast("Please login first");
            showSection("auth");
            return;
        }
        document.getElementById("cart-section").classList.remove("hidden");
        loadCart();
    } else if (sectionName === "checkout") {
        document.getElementById("checkout-section").classList.remove("hidden");
    } else if (sectionName === "orders") {
        document.getElementById("orders-section").classList.remove("hidden");
        loadOrders();
    }
}

function updateAuthUI() {
    const authBtn = document.getElementById("auth-btn");
    const logoutBtn = document.getElementById("logout-btn");
    
    if (token) {
        authBtn.classList.add("hidden");
        logoutBtn.classList.remove("hidden");
    } else {
        authBtn.classList.remove("hidden");
        logoutBtn.classList.add("hidden");
    }
}


function switchAuthTab(tab) {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".auth-form").forEach(f => f.classList.add("hidden"));
    
    if (tab === "login") {
        document.querySelectorAll(".tab-btn")[0].classList.add("active");
        document.getElementById("login-form").classList.remove("hidden");
    } else {
        document.querySelectorAll(".tab-btn")[1].classList.add("active");
        document.getElementById("register-form").classList.remove("hidden");
    }
}

document.getElementById("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;
    const errorEl = document.getElementById("login-error");
    errorEl.textContent = "";

    try {
        const formData = new URLSearchParams();
        formData.append("username", email);
        formData.append("password", password);

        const res = await fetch(API_URL + "/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: formData
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Login failed");

        token = data.access_token;
        localStorage.setItem("token", token);
        updateAuthUI();
        showToast("Login successful!");
        showSection("products");
        loadCartCount();
    } catch (err) {
        errorEl.textContent = err.message;
    }
});

document.getElementById("register-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const full_name = document.getElementById("register-name").value;
    const email = document.getElementById("register-email").value;
    const password = document.getElementById("register-password").value;
    const errorEl = document.getElementById("register-error");
    errorEl.textContent = "";

    try {
        const res = await fetch(API_URL + "/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ full_name, email, password })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Registration failed");

        showToast("Registration successful! Please login.");
        switchAuthTab("login");
        document.getElementById("login-email").value = email;
    } catch (err) {
        errorEl.textContent = err.message;
    }
});

function logout() {
    token = null;
    localStorage.removeItem("token");
    updateAuthUI();
    document.getElementById("cart-count").textContent = "0";
    showToast("Logged out");
    showSection("auth");
}


async function loadProducts() {
    const grid = document.getElementById("products-grid");
    grid.innerHTML = "<p>Loading products...</p>";

    try {
        const res = await fetch(API_URL + "/products/");
        const products = await res.json();

        if (products.length === 0) {
            grid.innerHTML = "<p class='empty-message'>No products available yet. Create some from the API docs.</p>";
            return;
        }

        grid.innerHTML = products.map(p => `
            <div class="product-card">
                <div class="product-image">📦</div>
                <div class="product-info">
                    <h3>${p.name}</h3>
                    <p>${p.description || "No description"}</p>
                    <div class="price">$${p.price.toFixed(2)}</div>
                    <div class="stock">Stock: ${p.stock}</div>
                    <button class="btn primary small" onclick="addToCart(${p.id})" ${p.stock === 0 ? "disabled" : ""}>
                        ${p.stock === 0 ? "Out of Stock" : "Add to Cart"}
                    </button>
                </div>
            </div>
        `).join("");
    } catch (err) {
        grid.innerHTML = "<p class='error'>Failed to load products. Is the backend running?</p>";
    }
}


async function loadCartCount() {
    if (!token) return;
    try {
        const res = await fetch(API_URL + "/cart/", {
            headers: { "Authorization": "Bearer " + token }
        });
        if (res.ok) {
            const items = await res.json();
            const count = items.reduce((sum, item) => sum + item.quantity, 0);
            document.getElementById("cart-count").textContent = count;
        }
    } catch (err) {}
}

async function loadCart() {
    const container = document.getElementById("cart-items");
    const summary = document.getElementById("cart-summary");
    const emptyMsg = document.getElementById("empty-cart");

    container.innerHTML = "<p>Loading cart...</p>";
    summary.classList.add("hidden");
    emptyMsg.classList.add("hidden");

    try {
        const res = await fetch(API_URL + "/cart/", {
            headers: { "Authorization": "Bearer " + token }
        });
        const items = await res.json();

        if (!res.ok) throw new Error("Failed to load cart");

        if (items.length === 0) {
            container.innerHTML = "";
            emptyMsg.classList.remove("hidden");
            document.getElementById("cart-count").textContent = "0";
            return;
        }

        let total = 0;
        container.innerHTML = items.map(item => {
            const itemTotal = item.product.price * item.quantity;
            total += itemTotal;
            return `
                <div class="cart-item">
                    <div class="cart-item-info">
                        <h3>${item.product.name}</h3>
                        <p>$${item.product.price.toFixed(2)} each</p>
                    </div>
                    <div class="cart-item-actions">
                        <div class="quantity-control">
                            <button onclick="updateCartItem(${item.id}, ${item.quantity - 1})">-</button>
                            <span>${item.quantity}</span>
                            <button onclick="updateCartItem(${item.id}, ${item.quantity + 1})">+</button>
                        </div>
                        <strong>$${itemTotal.toFixed(2)}</strong>
                        <button class="btn danger" onclick="removeFromCart(${item.id})">Remove</button>
                    </div>
                </div>
            `;
        }).join("");

        document.getElementById("cart-total").textContent = total.toFixed(2);
        summary.classList.remove("hidden");
        document.getElementById("cart-count").textContent = items.reduce((s, i) => s + i.quantity, 0);
    } catch (err) {
        container.innerHTML = "<p class='error'>" + err.message + "</p>";
    }
}

async function addToCart(productId) {
    if (!token) {
        showToast("Please login first");
        showSection("auth");
        return;
    }

    try {
        const res = await fetch(API_URL + "/cart/", {
            method: "POST",
            headers: {
                "Authorization": "Bearer " + token,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ product_id: productId, quantity: 1 })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Failed to add to cart");

        showToast("Added to cart!");
        loadCartCount();
    } catch (err) {
        showToast(err.message);
    }
}

async function updateCartItem(itemId, quantity) {
    if (quantity < 1) {
        removeFromCart(itemId);
        return;
    }

    try {
        const res = await fetch(API_URL + "/cart/" + itemId, {
            method: "PUT",
            headers: {
                "Authorization": "Bearer " + token,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ quantity: quantity })
        });

        if (!res.ok) {
            const data = await res.json();
            throw new Error(data.detail || "Failed to update");
        }
        loadCart();
    } catch (err) {
        showToast(err.message);
    }
}

async function removeFromCart(itemId) {
    try {
        const res = await fetch(API_URL + "/cart/" + itemId, {
            method: "DELETE",
            headers: { "Authorization": "Bearer " + token }
        });
        if (!res.ok) throw new Error("Failed to remove");
        showToast("Item removed");
        loadCart();
    } catch (err) {
        showToast(err.message);
    }
}


function showCheckout() {
    showSection("checkout");
}

document.getElementById("checkout-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const address = document.getElementById("shipping-address").value;
    const errorEl = document.getElementById("checkout-error");
    errorEl.textContent = "";

    try {
        const res = await fetch(API_URL + "/orders/", {
            method: "POST",
            headers: {
                "Authorization": "Bearer " + token,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ shipping_address: address })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Order failed");

        showToast("Order placed successfully!");
        document.getElementById("cart-count").textContent = "0";
        showSection("orders");
    } catch (err) {
        errorEl.textContent = err.message;
    }
});


async function loadOrders() {
    const container = document.getElementById("orders-list");
    container.innerHTML = "<p>Loading orders...</p>";

    try {
        const res = await fetch(API_URL + "/orders/", {
            headers: { "Authorization": "Bearer " + token }
        });
        const orders = await res.json();

        if (orders.length === 0) {
            container.innerHTML = "<p class='empty-message'>No orders yet</p>";
            return;
        }

        container.innerHTML = orders.map(order => `
            <div class="order-card">
                <div class="order-header">
                    <div>
                        <strong>Order #${order.id}</strong>
                        <div style="font-size: 0.85rem; color: #666;">
                            ${new Date(order.created_at).toLocaleString()}
                        </div>
                    </div>
                    <span class="status ${order.status}">${order.status}</span>
                </div>
                <div>
                    ${order.items.map(i => `
                        <div style="margin: 5px 0;">
                            ${i.product.name} x ${i.quantity} — $${(i.price * i.quantity).toFixed(2)}
                        </div>
                    `).join("")}
                </div>
                <div style="margin-top: 12px; font-weight: 600;">
                    Total: $${order.total_amount.toFixed(2)}
                </div>
                <div style="font-size: 0.9rem; color: #666; margin-top: 5px;">
                    Ship to: ${order.shipping_address}
                </div>
            </div>
        `).join("");
    } catch (err) {
        container.innerHTML = "<p class='error'>Failed to load orders</p>";
    }
}


updateAuthUI();
if (token) {
    showSection("products");
    loadCartCount();
} else {
    showSection("auth");
}