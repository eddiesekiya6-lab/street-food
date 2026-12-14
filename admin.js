
import { db, auth } from "./firebase.js";

import {
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js";

import {
    collection,
    getDocs,
    addDoc,
    updateDoc,
    deleteDoc,
    doc
} from "https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js";

// ===================================
// ELEMENTS
// ===================================

const loginSection = document.getElementById("login-section");
const dashboardSection = document.getElementById("dashboard-section");

const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");

const menuForm = document.getElementById("menu-form");
const menuList = document.getElementById("admin-menu-list");
const ordersList = document.getElementById("admin-orders-list");

const totalItems = document.getElementById("total-items");
const availableItems = document.getElementById("available-items");

const logoutBtn = document.getElementById("logout-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");

let currentImageUrl = "";

// ===================================
// CLOUDINARY SETTINGS
// ===================================

const CLOUDINARY_CLOUD_NAME = "rwvsclaf";
const CLOUDINARY_UPLOAD_PRESET = "streetfood_upload";

// ===================================
// MANAGER LOGIN
// ===================================

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginError.textContent = "Logging in...";

    try {
        const result = await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

        console.log("Login successful:", result.user.uid);
        loginError.textContent = "Login successful!";

    } catch (error) {
        console.error("Firebase Login Error:", error);
        loginError.textContent = error.code + ": " + error.message;
    }
});

// ===================================
// CHECK LOGIN STATUS
// ===================================

const allowedUIDs = [
    "n9wab9GRNzUjviP4eqNxUFXietz2"
];

onAuthStateChanged(auth, async (user) => {

    console.log("Current Firebase user:", user?.uid);

    if (user && allowedUIDs.includes(user.uid)) {

        console.log("Authorised! Opening dashboard...");

        loginSection.hidden = true;
        dashboardSection.hidden = false;

        await loadAdminMenu();
        await loadAdminOrders();

    } else {

        loginSection.hidden = false;
        dashboardSection.hidden = true;

        if (user) {
            alert("You are not authorised to access this dashboard.");
            await signOut(auth);
        }
    }
});

// ===================================
// LOGOUT
// ===================================

logoutBtn.addEventListener("click", async () => {
    await signOut(auth);
});

// ===================================
// LOAD MENU ITEMS
// ===================================

async function loadAdminMenu() {

    menuList.textContent = "Loading menu items...";

    try {
        const snapshot = await getDocs(collection(db, "menuItems"));

        menuList.innerHTML = "";

        let availableCount = 0;

        totalItems.textContent = snapshot.size;

        if (snapshot.empty) {
            menuList.textContent = "No menu items found.";
            availableItems.textContent = "0";
            return;
        }

        snapshot.forEach((documentSnapshot) => {

            const item = documentSnapshot.data();

            if (item.available === true) {
                availableCount++;
            }

            const card = document.createElement("div");
            card.className = "admin-menu-item";

            const details = document.createElement("div");

            const name = document.createElement("h3");
            name.textContent = item.name;

            const category = document.createElement("p");
            category.textContent = "Category: " + item.category;

            const price = document.createElement("p");
            price.textContent = "Price: MWK " +
                Number(item.price).toLocaleString("en-US");

            const status = document.createElement("p");
            status.textContent = item.available
                ? "Available"
                : "Unavailable";

            details.append(name, category, price, status);

            const editButton = document.createElement("button");
            editButton.textContent = "Edit";
            editButton.addEventListener("click", () => {
                editMenuItem(documentSnapshot.id, item);
            });

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.addEventListener("click", () => {
                removeMenuItem(documentSnapshot.id, item.name);
            });

            card.append(details, editButton, deleteButton);
            menuList.appendChild(card);
        });

        availableItems.textContent = availableCount;

    } catch (error) {
        console.error("Menu loading error:", error);
        menuList.textContent =
            "Unable to load menu items. Check permissions.";
    }
}


// ===================================
// LOAD CUSTOMER ORDERS
// ===================================

async function loadAdminOrders() {

    ordersList.textContent = "Loading customer orders...";

    try {

        const snapshot = await getDocs(collection(db, "orders"));

        ordersList.innerHTML = "";

        if (snapshot.empty) {
            ordersList.textContent = "No customer orders yet.";
            return;
        }

        snapshot.forEach((orderDoc) => {

            const order = orderDoc.data();

            const card = document.createElement("div");
            card.className = "admin-order-card";

            const heading = document.createElement("h3");
            heading.textContent = `Order #${orderDoc.id}`;

            const customer = document.createElement("p");
            customer.textContent = `Customer: ${order.customerName}`;

            const phone = document.createElement("p");
            phone.textContent = `Phone: ${order.customerPhone}`;

            const orderType = document.createElement("p");
            orderType.textContent = `Order Type: ${order.orderType}`;

            const itemsHeading = document.createElement("h4");
            itemsHeading.textContent = "Ordered Items";

            const itemsList = document.createElement("ul");

            (order.items || []).forEach(item => {
                const li = document.createElement("li");
                li.textContent =
                    `${item.name} × ${item.quantity} — MWK ${Number(item.subtotal).toLocaleString("en-US")}`;

                itemsList.appendChild(li);
            });

            const total = document.createElement("h3");
            total.textContent =
                `Total: MWK ${Number(order.total).toLocaleString("en-US")}`;

            const payment = document.createElement("p");
            payment.textContent =
                `Payment: ${order.paymentMethod} (${order.paymentStatus})`;

            const statusLabel = document.createElement("label");
            statusLabel.textContent = "Order Status: ";

            const statusSelect = document.createElement("select");

            ["New", "Preparing", "Ready", "Completed", "Cancelled"]
                .forEach(status => {

                    const option = document.createElement("option");
                    option.value = status;
                    option.textContent = status;

                    statusSelect.appendChild(option);
                });

            statusSelect.value = order.orderStatus || "New";

            statusSelect.addEventListener("change", async () => {

                try {

                    await updateDoc(doc(db, "orders", orderDoc.id), {
                        orderStatus: statusSelect.value
                    });

                    alert("Order status updated!");

                } catch (error) {

                    console.error("Order update error:", error);
                    alert("Could not update order status.");

                    statusSelect.value = order.orderStatus || "New";
                }
            });

            statusLabel.appendChild(statusSelect);

            card.append(
                heading,
                customer,
                phone,
                orderType,
                itemsHeading,
                itemsList,
                total,
                payment,
                statusLabel
            );

            ordersList.appendChild(card);

        });

    } catch (error) {

        console.error("Orders loading error:", error);

        ordersList.textContent =
            "Unable to load orders. Check Firestore permissions.";
    }
}

// ===================================
// UPLOAD IMAGE TO CLOUDINARY
// ===================================

async function uploadImageToCloudinary(imageFile) {

    const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;

    const formData = new FormData();

    formData.append("file", imageFile);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

    const response = await fetch(url, {
        method: "POST",
        body: formData
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.error?.message || "Image upload failed."
        );
    }

    return result.secure_url;
}

// ===================================
// ADD OR UPDATE MENU ITEM
// ===================================

menuForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const itemId = document.getElementById("item-id").value;
    const imageFile = document.getElementById("food-image").files[0];

    const saveButton = document.getElementById("save-item-btn");
    const formMessage = document.getElementById("form-message");

    const item = {
        name: document.getElementById("food-name").value.trim(),
        category: document.getElementById("food-category").value,
        price: Number(document.getElementById("food-price").value),
        description: document.getElementById("food-description").value.trim(),
        image: currentImageUrl,
        available: document.getElementById("food-available").checked
    };

    if (
        !item.name ||
        !Number.isFinite(item.price) ||
        item.price <= 0 ||
        (!imageFile && !item.image)
    ) {
        formMessage.textContent =
            "Please enter valid food details and select an image.";
        return;
    }

    if (imageFile && !imageFile.type.startsWith("image/")) {
        formMessage.textContent = "Please select a valid image.";
        return;
    }

    if (imageFile && imageFile.size > 5 * 1024 * 1024) {
        formMessage.textContent = "Image must be smaller than 5MB.";
        return;
    }

    saveButton.disabled = true;

    try {

        // Upload a newly selected image to Cloudinary
        if (imageFile) {
            formMessage.textContent = "Uploading image...";

            item.image = await uploadImageToCloudinary(imageFile);
        }

        formMessage.textContent = "Saving menu item...";

        if (itemId) {

            await updateDoc(doc(db, "menuItems", itemId), item);

            formMessage.textContent =
                "Food item updated successfully!";

        } else {

            await addDoc(collection(db, "menuItems"), item);

            formMessage.textContent =
                "Food item added successfully!";
        }

        currentImageUrl = "";

        resetMenuForm();

        await loadAdminMenu();

    } catch (error) {

        console.error("Menu save error:", error);

        formMessage.textContent = error.message;

    } finally {

        saveButton.disabled = false;
    }
});

// ===================================
// EDIT MENU ITEM
// ===================================

function editMenuItem(id, item) {

    document.getElementById("item-id").value = id;
    document.getElementById("food-name").value = item.name || "";

    currentImageUrl = item.image || "";

    document.getElementById("food-category").value =
        item.category || "burgers";

    document.getElementById("food-price").value = item.price || "";

    document.getElementById("food-description").value =
        item.description || "";

    document.getElementById("food-available").checked =
        item.available === true;

    document.getElementById("form-heading").textContent =
        "Edit Food Item";

    document.getElementById("save-item-btn").textContent =
        "Update Food Item";

    cancelEditBtn.hidden = false;

    menuForm.scrollIntoView({ behavior: "smooth" });
}

// ===================================
// DELETE MENU ITEM
// ===================================

async function removeMenuItem(id, name) {

    const confirmed = confirm(
        `Are you sure you want to delete ${name}?`
    );

    if (!confirmed) return;

    try {

        await deleteDoc(doc(db, "menuItems", id));

        await loadAdminMenu();

    } catch (error) {

        console.error(error);

        alert("Could not delete item. Check Firestore permissions.");
    }
}

// ===================================
// RESET FORM
// ===================================

function resetMenuForm() {

    menuForm.reset();

    currentImageUrl = "";

    document.getElementById("item-id").value = "";

    document.getElementById("food-available").checked = true;

    document.getElementById("form-heading").textContent =
        "Add New Food Item";

    document.getElementById("save-item-btn").textContent =
        "Add Food Item";

    cancelEditBtn.hidden = true;
}

cancelEditBtn.addEventListener("click", resetMenuForm);
