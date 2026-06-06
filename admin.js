const BASE_URL = "https://knitknotkart-backend.onrender.com/api/admin";

// check login status at page loading 
document.addEventListener("DOMContentLoaded", () => {
    const adminToken = localStorage.getItem("adminToken");

    if (adminToken === "SECRET_ADMIN_TOKEN_XYZ123") {
        showAdminDashboard();
    } else {
        localStorage.removeItem("adminToken");
        document.getElementById("login-container").style.display = "block";
        document.getElementById("admin-main-content").style.display = "none";
    }
});

// 🔑 2. Login verification handler
async function handleAdminLogin() {
    const userInp = document.getElementById("admin-username").value;
    const passInp = document.getElementById("admin-password").value;
    const errorMsg = document.getElementById("login-error");

    try {
        const response = await fetch('https://knitknotkart-backend.onrender.com/api/admin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: userInp, password: passInp })
        });

        const data = await response.json();

        if (response.ok && data.success) {
            localStorage.setItem("adminToken", data.token);
            showAdminDashboard();
        } else {
            errorMsg.style.display = "block";
        }
    } catch (err) {
        console.error("Login error:", err);
    }
}

// 🔓 3. Dashboard and authenticated data show 
function showAdminDashboard() {
    document.getElementById("login-container").style.display = "none";
    document.getElementById("admin-main-content").style.display = "block";
    
    
    fetchAdminOrders();
    fetchAdminProducts();
}

// 🚪 4. Logout Handler
function handleAdminLogout() {
    localStorage.removeItem("adminToken");
    window.location.reload();
}

// Tab Switching Mechanism
function switchTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.sidebar button').forEach(el => el.classList.remove('active'));

    if (tabName === 'orders') {
        document.getElementById('section-orders').classList.add('active');
        document.getElementById('tab-orders-btn').classList.add('active');
    } else {
        document.getElementById('section-products').classList.add('active');
        document.getElementById('tab-products-btn').classList.add('active');
    }
}

// ====================================================
// 📦 ORDERS CORE LOGIC (With Security Header)
// ====================================================
async function fetchAdminOrders() {
    try {
        const response = await fetch(`${BASE_URL}/orders`, {
            headers: { "Authorization": localStorage.getItem("adminToken") }
        });
        const data = await response.json();
        if (response.ok && data.success) {
            document.getElementById("total-orders-count").innerText = `Total Orders: ${data.count}`;
            renderOrdersTable(data.orders);
        }
    } catch (error) {
        console.error("Orders load failed:", error);
    }
}

function renderOrdersTable(orders) {
    const tbody = document.getElementById("orders-tbody");
    tbody.innerHTML = orders.length === 0 ? `<tr><td colspan="6" style="text-align: center;">No orders yet!</td></tr>` : "";

    orders.forEach(order => {
        let items = [];
        try { items = JSON.parse(order.productName); } catch (e) { items = []; }
        const itemsHTML = items.length > 0
            ? items.map(item => `<li>${item.name} <strong>(x${item.qty})</strong></li>`).join('')
            : `<li>${order.productName}</li>`;

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><strong>${order.customerName}</strong><br><small>${order.email}</small><br><small>Ph: ${order.phone || 'N/A'}</small></td>
            <td><span style="font-size: 0.9rem;">${order.address}</span></td>
            <td><ul style="padding-left:15px; margin:0;">${itemsHTML}</ul></td>
            <td><strong>₹${order.amount}</strong></td>
            <td><span class="status-tag ${order.paymentStatus === 'Paid' ? 'status-paid' : 'status-dispatched'}">${order.paymentStatus}</span></td>
            <td>
                ${order.paymentStatus === 'Paid' ?
                `<button class="btn btn-primary" style="font-size:0.8rem; padding:5px 10px;" onclick="updateOrderStatus('${order._id}', 'Dispatched')">Dispatch</button>` :
                `<span style="color: green; font-size: 0.9rem;">✅ Dispatched</span>`
                }
            </td>
        `;
        tbody.appendChild(tr);
    });
}

async function updateOrderStatus(orderId, newStatus) {
    try {
        const response = await fetch(`${BASE_URL}/orders/${orderId}`, {
            method: "PATCH",
            headers: { 
                "Content-Type": "application/json",
                "Authorization": localStorage.getItem("adminToken")
            },
            body: JSON.stringify({ status: newStatus })
        });
        if (response.ok) { alert("Status tracking updated!"); fetchAdminOrders(); }
    } catch (error) { alert("Error updating order status."); }
}

// ====================================================
// 🛍️ PRODUCTS CRUD LOGIC (With Security Header)
// ====================================================
async function fetchAdminProducts() {
    try {
        const response = await fetch(`${BASE_URL}/products`, {
            headers: { "Authorization": localStorage.getItem("adminToken") }
        });
        const data = await response.json();
        if (response.ok && data.success) {
            renderProductsTable(data.products);
        }
    } catch (error) {
        console.error("Inventory loading error:", error);
    }
}

function renderProductsTable(products) {
    const tbody = document.getElementById("products-tbody");
    tbody.innerHTML = products.length === 0 ? `<tr><td colspan="5" style="text-align: center;">No products in database!</td></tr>` : "";

    products.forEach(p => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><img src="${p.img}" width="50" height="50" style="object-fit:cover; border-radius:4px;" onerror="this.src='https://via.placeholder.com/50'"></td>
            <td><strong>${p.name}</strong><br><small style="color:#777;">Cat: ${p.category || 'Flowers'}</small></td>
            <td><span style="font-size:0.85rem;">${p.description}</span></td>
            <td><strong>₹${p.price}</strong></td>
            <td>
                <button class="btn" style="background:#f0ad4e; color:white; font-size:0.8rem; padding:4px 8px;" onclick="openEditForm('${p._id}', '${p.name}', \`${p.description.replace(/'/g, "\\'")}\`, ${p.price}, '${p.img}', '${p.category || 'Flowers'}')">Edit</button>
                <button class="btn btn-danger" style="font-size:0.8rem; padding:4px 8px;" onclick="deleteProduct('${p._id}')">Remove</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function showAddForm() {
    document.getElementById("product-form-card").classList.remove("hidden");
    document.getElementById("form-title").innerText = "Add New Crochet Product";
    document.getElementById("product-crud-form").reset();
    document.getElementById("prod-id").value = "";
}

function hideProductForm() {
    document.getElementById("product-form-card").classList.add("hidden");
}

function openEditForm(id, name, desc, price, img, category) {
    document.getElementById("product-form-card").classList.remove("hidden");
    document.getElementById("form-title").innerText = "Edit Product Details";
    document.getElementById("prod-id").value = id;
    document.getElementById("prod-name").value = name;
    document.getElementById("prod-desc").value = desc;
    document.getElementById("prod-price").value = price;
    document.getElementById("prod-img").value = img;
    document.getElementById("prod-category").value = category || "Flowers";
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.getElementById("product-crud-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("prod-id").value;

    const payload = {
        name: document.getElementById("prod-name").value,
        description: document.getElementById("prod-desc").value,
        price: Number(document.getElementById("prod-price").value),
        img: document.getElementById("prod-img").value,
        category: document.getElementById("prod-category").value
    };
    const url = id ? `${BASE_URL}/products/${id}` : `${BASE_URL}/products`;
    const method = id ? "PUT" : "POST";

    try {
        const response = await fetch(url, {
            method: method,
            headers: { 
                "Content-Type": "application/json",
                "Authorization": localStorage.getItem("adminToken")
            },
            body: JSON.stringify(payload)
        });
        const data = await response.json();

        if (response.ok && data.success) {
            alert(data.message);
            hideProductForm();
            fetchAdminProducts();
        }
    } catch (error) {
        alert("Operation failed, check server logs.");
    }
});

async function deleteProduct(id) {
    if (!confirm("ARE YOU SURE TO REMOVE THIS PRODUCT FROM DATABASE?")) return;
    try {
        const response = await fetch(`${BASE_URL}/products/${id}`, { 
            method: "DELETE",
            headers: { "Authorization": localStorage.getItem("adminToken") }
        });
        if (response.ok) {
            alert("Product permanently deleted!");
            fetchAdminProducts();
        }
    } catch (error) {
        alert("Delete request operation failed.");
    }
}