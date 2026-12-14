const RESTAURANT_WHATSAPP = "265896917009";
import { db } from "./firebase.js";

import {
    collection,
    getDocs,
    addDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js";
// ===================================

const filterButtons = document.querySelectorAll(".filter-btn");
const menuGrid = document.getElementById("menu-grid");

let menuItems = [];
let selectedCategory = "all";

// ===================================
// LOAD MENU ITEMS FROM FIREBASE
// ===================================

async function loadMenu() {
    try {
        const menuSnapshot = await getDocs(collection(db, "menuItems"));

        menuItems = [];

        menuSnapshot.forEach((doc) => {
            const item = {
                id: doc.id,
                ...doc.data()
            };

            if (item.available === true) {
                menuItems.push(item);
            }
        });

        displayMenu();

    } catch (error) {
        console.error("Error loading menu:", error);

        menuGrid.innerHTML = `
            <p>Unable to load the menu. Please try again later.</p>
        `;
    }
}


// ===================================
// DISPLAY MENU ITEMS
// ===================================

function displayMenu() {
    menuGrid.innerHTML = "";

    const filteredItems = menuItems.filter(item => {
        return selectedCategory === "all" ||
            item.category.toLowerCase() === selectedCategory;
    });

    if (filteredItems.length === 0) {
        menuGrid.innerHTML = "<p>No food items available in this category.</p>";
        return;
    }

    filteredItems.forEach(item => {
        const card = document.createElement("article");

        card.className = "menu-card";
        card.dataset.category = item.category.toLowerCase();

        const image = document.createElement("img");
        image.src = item.image;
        image.alt = item.name;

        const cardInfo = document.createElement("div");
        cardInfo.className = "card-info";

        const heading = document.createElement("h3");
        heading.textContent = item.name;

        const description = document.createElement("p");
        description.textContent = item.description || "";

        const price = document.createElement("span");
        price.className = "price";
        price.textContent = formatMoney(Number(item.price));

        const button = document.createElement("button");
        button.className = "add-to-cart";
        button.textContent = "Add to Cart";
        button.dataset.name = item.name;
        button.dataset.price = item.price;

        cardInfo.append(heading, description, price, button);
        card.append(image, cardInfo);

        menuGrid.appendChild(card);
    });
}
filterButtons.forEach(button => {
    button.addEventListener("click", () => {

        selectedCategory = button.dataset.category;

        filterButtons.forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        displayMenu();
    });
});


// ===================================
// SHOPPING CART
// ===================================

const STORAGE_KEY = "streetFoodCart";

let cart = [];

try {
    cart = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

    if (!Array.isArray(cart)) {
        cart = [];
    }
} catch (error) {
    cart = [];
}

const cartItems = document.getElementById("cart-items");
const cartTotal = document.getElementById("cart-total");
const cartCount = document.getElementById("cart-count");

function saveCart() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
}

function formatMoney(amount) {
    return "MWK " + amount.toLocaleString("en-US");
}


// ===================================
// ADD FOOD TO CART
// ===================================

function addToCart(name, price) {
    const existingItem = cart.find(item => item.name === name);

    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            name: name,
            price: price,
            quantity: 1
        });
    }

    displayCart();
}


// ===================================
// DISPLAY CART
// ===================================

function displayCart() {
    cartItems.innerHTML = "";

    if (cart.length === 0) {
        cartItems.innerHTML = "<p>Your cart is currently empty.</p>";
    }

    cart.forEach((item, index) => {
        cartItems.innerHTML += `
            <div class="cart-item">

                <div>
                    <h4>${item.name}</h4>
                    <p>${formatMoney(item.price)} each</p>
                </div>

                <div class="cart-controls">
                    <button data-action="decrease" data-index="${index}">-</button>

                    <span>${item.quantity}</span>

                    <button data-action="increase" data-index="${index}">+</button>

                    <button class="remove-item"
                        data-action="remove"
                        data-index="${index}">
                        Remove
                    </button>
                </div>

                <strong>
                    ${formatMoney(item.price * item.quantity)}
                </strong>

            </div>
        `;
    });

    const total = cart.reduce((sum, item) => {
        return sum + item.price * item.quantity;
    }, 0);

    cartTotal.textContent = formatMoney(total);

    if (cartCount) {
        cartCount.textContent = cart.reduce((sum, item) => {
            return sum + item.quantity;
        }, 0);
    }

    saveCart();
}

// ===================================
// ADD TO CART BUTTONS
// ===================================

menuGrid.addEventListener("click", event => {

    const button = event.target.closest(".add-to-cart");

    if (!button) return;

    const name = button.dataset.name;
    const price = Number(button.dataset.price);

    addToCart(name, price);

});


// ===================================
// CHANGE QUANTITY OR REMOVE ITEMS
// ===================================

cartItems.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const index = Number(button.dataset.index);
    const action = button.dataset.action;

    if (!cart[index]) return;

    if (action === "increase") {
        cart[index].quantity++;
    }

    if (action === "decrease") {
        cart[index].quantity--;

        if (cart[index].quantity <= 0) {
            cart.splice(index, 1);
        }
    }

    if (action === "remove") {
        cart.splice(index, 1);
    }

    displayCart();
});




// ===================================
// WHATSAPP CHECKOUT & SAVE ORDER
// ===================================

const checkoutBtn = document.getElementById("checkout-btn");

checkoutBtn.addEventListener("click", async function () {

    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    const name = document.getElementById("customer-name").value.trim();
    const phone = document.getElementById("customer-phone").value.trim();
    const orderType = document.getElementById("order-type").value;
    const location = document.getElementById("customer-location").value.trim();

    if (!name || !phone || !orderType) {
        alert("Please fill in your customer details.");
        return;
    }

    const orderItems = cart.map(item => ({
        name: item.name,
        price: Number(item.price),
        quantity: Number(item.quantity),
        subtotal: Number(item.price) * Number(item.quantity)
    }));

    const total = orderItems.reduce((sum, item) => {
        return sum + item.subtotal;
    }, 0);

    const order = {
        customerName: name,
        customerPhone: phone,
        orderType: orderType,
        location: location,
        items: orderItems,
        total: total,
        paymentMethod: "Cash",
        paymentStatus: "Pending",
        orderStatus: "New",
        createdAt: serverTimestamp()
    };

    try {

        checkoutBtn.disabled = true;
        checkoutBtn.textContent = "Saving Order...";

        // SAVE ORDER TO FIRESTORE
        const orderRef = await addDoc(collection(db, "orders"), order);

        // CREATE WHATSAPP MESSAGE
        let message = `*NEW FOOD ORDER*\n\n`;
        message += `*Order ID:* ${orderRef.id}\n`;
        message += `*Customer:* ${name}\n`;
        message += `*Phone:* ${phone}\n`;
        message += `*Order Type:* ${orderType}\n`;

        if (location) {
            message += `*Location:* ${location}\n`;
        }

        message += `*Payment:* Cash (Pending)\n`;
        message += `\n*ORDER ITEMS:*\n`;

        orderItems.forEach((item, index) => {
            message += `\n${index + 1}. ${item.name}\n`;
            message += `   Quantity: ${item.quantity}\n`;
            message += `   Price: MWK ${item.subtotal.toLocaleString()}\n`;
        });

        message += `\n*TOTAL: MWK ${total.toLocaleString()}*`;

        const whatsappURL =
            `https://wa.me/${RESTAURANT_WHATSAPP}?text=${encodeURIComponent(message)}`;

        window.open(whatsappURL, "_blank");

        alert("Your order has been saved successfully!");

        // CLEAR CART AFTER SUCCESSFUL SAVE
        cart = [];
        displayCart();

    } catch (error) {

        console.error("Error saving order:", error);
        alert("We couldn't save your order. Please try again.");

    } finally {

        checkoutBtn.disabled = false;
        checkoutBtn.textContent = "Proceed to Checkout";

    }

});




// ===================================
// MOBILE NAVIGATION
// ===================================

const menuToggle = document.getElementById("menu-toggle");
const navLinks = document.getElementById("nav-links");

if (menuToggle && navLinks) {

    menuToggle.addEventListener("click", () => {
        navLinks.classList.toggle("active");

        const isOpen = navLinks.classList.contains("active");

        menuToggle.setAttribute("aria-expanded", isOpen);

        menuToggle.setAttribute(
            "aria-label",
            isOpen ? "Close navigation menu" : "Open navigation menu"
        );
    });

    document.querySelectorAll(".nav-links a").forEach(link => {
        link.addEventListener("click", () => {
            navLinks.classList.remove("active");

            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Open navigation menu");
        });
    });
}


// ===================================
// LOAD SAVED CART
// ===================================

displayCart();
loadMenu();