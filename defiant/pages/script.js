const API_URL = "/api";


let products = [];
let selectedProduct = null;

let selectedGender =
    new URLSearchParams(window.location.search).get("gender") || "all";

let selectedCategory = "all";

const BAG_KEY = "defiant-couture-shopping-bag";

function readBag() {
    try {
        const savedBag = JSON.parse(localStorage.getItem(BAG_KEY));
        return Array.isArray(savedBag) ? savedBag : [];
    } catch (error) {
        return [];
    }
}

let bag = readBag();

const money = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
});

function formatMoney(amount) {
    return money.format(Number(amount) || 0);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (character) {
        const replacements = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return replacements[character];
    });
}

function formatLabel(value) {
    return String(value || "")
        .split("-")
        .map(function (word) {
            return word.charAt(0).toUpperCase() + word.slice(1);
        })
        .join(" ");
}

function saveBag() {
    localStorage.setItem(BAG_KEY, JSON.stringify(bag));
    updateBagCount();
}


function updateBagCount() {
    const count = document.getElementById("bag-count");

    if (!count) {
        return;
    }

    const totalQuantity = bag.reduce(function (total, item) {
        return total + item.quantity;
    }, 0);

    count.textContent = totalQuantity;
}


async function loadProducts() {
    try {
        const response = await fetch(API_URL + "/products");

        if (!response.ok) {
            throw new Error("The collection could not be loaded.");
        }

        products = await response.json();

        renderFeaturedProducts();
        applyFilters();
        renderBag();
    } catch (error) {
        const featuredGrid = document.getElementById("featured-grid");
        const productGrid = document.getElementById("product-grid");

        const message =
            '<p class="empty-message">The collection could not load. ' +
            'Please make sure the website server is running.</p>';

        if (featuredGrid) {
            featuredGrid.innerHTML = message;
        }

        if (productGrid) {
            productGrid.innerHTML = message;
        }
    }
}


function createProductCard(product) {
    return `
        <article class="product-card">
            <div class="product-image">
                <img
                    src="${escapeHTML(product.image)}"
                    alt="${escapeHTML(product.name)}"
                    loading="lazy"
                >
            </div>

            <div class="product-info">
                <h3>${escapeHTML(product.name)}</h3>

                <p class="product-category">
                    ${escapeHTML(formatLabel(product.gender))}
                    ·
                    ${escapeHTML(formatLabel(product.category))}
                </p>

                <p class="product-price">
                    ${formatMoney(product.price)}
                </p>

                <button
                    type="button"
                    class="button button-outline"
                    data-view-product="${escapeHTML(product.id)}"
                >
                    View Details
                </button>
            </div>
        </article>
    `;
}


function renderFeaturedProducts() {
    const featuredGrid = document.getElementById("featured-grid");

    if (!featuredGrid) {
        return;
    }

    const featuredProducts = products.slice(0, 4);

    if (featuredProducts.length === 0) {
        featuredGrid.innerHTML =
            '<p class="empty-message">No products are available yet.</p>';
        return;
    }

    featuredGrid.innerHTML = featuredProducts
        .map(createProductCard)
        .join("");
}


function applyFilters() {
    const productGrid = document.getElementById("product-grid");

    if (!productGrid) {
        return;
    }

    const filteredProducts = products.filter(function (product) {
        const genderMatches =
            selectedGender === "all" ||
            product.gender === selectedGender;

        const categoryMatches =
            selectedCategory === "all" ||
            product.category === selectedCategory;

        return genderMatches && categoryMatches;
    });

    productGrid.innerHTML = filteredProducts.length
        ? filteredProducts.map(createProductCard).join("")
        : '<p class="empty-message">No pieces match these filters.</p>';

    const productCount = document.getElementById("product-count");

    if (productCount) {
        productCount.textContent =
            filteredProducts.length + " pieces";
    }

    document.querySelectorAll("[data-gender]").forEach(function (button) {
        button.classList.toggle(
            "active",
            button.dataset.gender === selectedGender
        );
    });

    document.querySelectorAll("[data-category]").forEach(function (button) {
        button.classList.toggle(
            "active",
            button.dataset.category === selectedCategory
        );
    });
}


function openModal(name) {
    const modal = document.getElementById(name + "-modal");
    const backdrop = document.getElementById(name + "-backdrop");

    if (!modal || !backdrop) {
        return;
    }

    modal.hidden = false;
    backdrop.hidden = false;
    document.body.style.overflow = "hidden";
}

function closeModal(name) {
    const modal = document.getElementById(name + "-modal");
    const backdrop = document.getElementById(name + "-backdrop");

    if (modal) {
        modal.hidden = true;
    }

    if (backdrop) {
        backdrop.hidden = true;
    }

    const anyModalIsOpen = ["product", "bag", "checkout"].some(
        function (modalName) {
            const currentModal = document.getElementById(
                modalName + "-modal"
            );

            return currentModal && !currentModal.hidden;
        }
    );

    if (!anyModalIsOpen) {
        document.body.style.overflow = "";
    }
}

function openProduct(productId) {
    selectedProduct = products.find(function (product) {
        return product.id === productId;
    });

    if (!selectedProduct) {
        return;
    }

    const title = document.getElementById("product-modal-title");
    const details = document.getElementById("product-details");
    const size = document.getElementById("product-size");
    const message = document.getElementById("product-message");

    title.textContent = selectedProduct.name;

    details.innerHTML = `
        <div class="product-detail-layout">
            <img
                src="${escapeHTML(selectedProduct.image)}"
                alt="${escapeHTML(selectedProduct.name)}"
            >

            <div class="product-detail-copy">
                <span class="eyebrow">
                    ${escapeHTML(formatLabel(selectedProduct.gender))}
                </span>

                <p>${escapeHTML(selectedProduct.description)}</p>

                <p class="product-price">
                    ${formatMoney(selectedProduct.price)}
                </p>
            </div>
        </div>
    `;

    size.value = "";

    if (message) {
        message.hidden = true;
        message.textContent = "";
    }

    openModal("product");
}


function addSelectedProductToBag() {
    if (!selectedProduct) {
        return;
    }

    const size = document.getElementById("product-size").value;
    const message = document.getElementById("product-message");

    if (!size) {
        message.textContent = "Please select a size first.";
        message.hidden = false;
        return;
    }

    const existingItem = bag.find(function (item) {
        return item.id === selectedProduct.id && item.size === size;
    });

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        bag.push({
            id: selectedProduct.id,
            size: size,
            quantity: 1
        });
    }

    saveBag();
    renderBag();

    message.textContent = "Added to your shopping bag.";
    message.hidden = false;
}


function renderBag() {
    const itemsContainer = document.getElementById("bag-items");
    const totalContainer = document.getElementById("bag-total");

    if (!itemsContainer || !totalContainer) {
        return;
    }

    let total = 0;
    let itemCount = 0;

    const bagHTML = bag.map(function (item) {
        const product = products.find(function (entry) {
            return entry.id === item.id;
        });

        if (!product) {
            return "";
        }

        total += product.price * item.quantity;
        itemCount += item.quantity;

        return `
            <div class="bag-item">
                <div>
                    <strong>${escapeHTML(product.name)}</strong>

                    <p style="color: var(--grey); font-size: 12px;">
                        Size: ${escapeHTML(item.size)}
                    </p>

                    <p style="font-size: 13px;">
                        ${formatMoney(product.price * item.quantity)}
                    </p>
                </div>

                <div class="quantity-controls">
                    <button
                        type="button"
                        data-bag-action="decrease"
                        data-id="${escapeHTML(item.id)}"
                        data-size="${escapeHTML(item.size)}"
                        aria-label="Decrease quantity"
                    >−</button>

                    <span>${item.quantity}</span>

                    <button
                        type="button"
                        data-bag-action="increase"
                        data-id="${escapeHTML(item.id)}"
                        data-size="${escapeHTML(item.size)}"
                        aria-label="Increase quantity"
                    >+</button>

                    <button
                        type="button"
                        data-bag-action="remove"
                        data-id="${escapeHTML(item.id)}"
                        data-size="${escapeHTML(item.size)}"
                        aria-label="Remove item"
                    >×</button>
                </div>
            </div>
        `;
    }).join("");

    itemsContainer.innerHTML = itemCount > 0
        ? bagHTML
        : '<p class="empty-message">Your shopping bag is empty.</p>';

    totalContainer.textContent = "Total: " + formatMoney(total);

    const checkoutButton = document.getElementById("checkout-button");

    if (checkoutButton) {
        checkoutButton.disabled = itemCount === 0;
    }

    updateBagCount();
}


function updateBagItem(action, id, size) {
    const item = bag.find(function (entry) {
        return entry.id === id && entry.size === size;
    });

    if (!item) {
        return;
    }

    if (action === "increase") {
        item.quantity += 1;
    }

    if (action === "decrease") {
        item.quantity -= 1;

        if (item.quantity <= 0) {
            bag = bag.filter(function (entry) {
                return !(entry.id === id && entry.size === size);
            });
        }
    }

    if (action === "remove") {
        bag = bag.filter(function (entry) {
            return !(entry.id === id && entry.size === size);
        });
    }

    saveBag();
    renderBag();
}


function openCheckout() {
    if (bag.length === 0) {
        renderBag();
        closeModal("checkout");
        openModal("bag");
        return;
    }

    const form = document.getElementById("checkout-form");
    const message = document.getElementById("checkout-message");
    const summary = document.getElementById("checkout-summary");

    form.reset();
    form.hidden = false;

    message.hidden = true;
    message.textContent = "";

    let total = 0;

    summary.innerHTML = bag.map(function (item) {
        const product = products.find(function (entry) {
            return entry.id === item.id;
        });

        if (!product) {
            return "";
        }

        total += product.price * item.quantity;

        return `
            <p>
                ${escapeHTML(product.name)}
                · Size ${escapeHTML(item.size)}
                · Qty ${item.quantity}
                — ${formatMoney(product.price * item.quantity)}
            </p>
        `;
    }).join("") + `
        <p><strong>Total: ${formatMoney(total)}</strong></p>
    `;

    closeModal("bag");
    openModal("checkout");
}


async function submitOrder(event) {
    event.preventDefault();

    const form = document.getElementById("checkout-form");
    const message = document.getElementById("checkout-message");

    const order = {
        customer: {
            name: document.getElementById("customer-name").value.trim(),
            email: document.getElementById("customer-email").value.trim(),
            address: document.getElementById("customer-address").value.trim(),
            city: document.getElementById("customer-city").value.trim(),
            postalCode: document.getElementById("customer-postal").value.trim(),
            country: document.getElementById("customer-country").value.trim()
        },

        items: bag.map(function (item) {
            return {
                id: item.id,
                size: item.size,
                quantity: item.quantity
            };
        })
    };

    const submitButton = form.querySelector('button[type="submit"]');

    submitButton.disabled = true;
    submitButton.textContent = "Submitting...";

    try {
        const response = await fetch(API_URL + "/checkout", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(order)
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "The order could not be submitted.");
        }

        bag = [];
        saveBag();
        renderBag();

        form.hidden = true;

        message.textContent =
            "Thank you for your order. Your order number is " +
            result.orderNumber + ".";

        message.hidden = false;
    } catch (error) {
        message.textContent =
            error.message || "Something went wrong. Please try again.";

        message.hidden = false;
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Place Order";
    }
}


async function loadReviews() {
    const reviewList = document.getElementById("review-list");

    if (!reviewList) {
        return;
    }

    try {
        const response = await fetch(API_URL + "/reviews");

        if (!response.ok) {
            throw new Error("Reviews could not be loaded.");
        }

        const reviews = await response.json();

        if (!Array.isArray(reviews) || reviews.length === 0) {
            reviewList.innerHTML =
                '<p class="empty-message">' +
                'No reviews have been shared yet. Be the first to leave one.' +
                '</p>';

            return;
        }

        reviewList.innerHTML = reviews.map(function (review) {
            const rating = Math.max(
                1,
                Math.min(5, Number(review.rating) || 1)
            );

            const stars = "★".repeat(rating) + "☆".repeat(5 - rating);

            return `
                <article class="review-card">
                    <div class="review-stars">${stars}</div>

                    <p>${escapeHTML(review.text)}</p>

                    <h3>${escapeHTML(review.name)}</h3>
                </article>
            `;
        }).join("");
    } catch (error) {
        reviewList.innerHTML =
            '<p class="empty-message">' +
            'Reviews could not load. Please try again later.' +
            '</p>';
    }
}


async function submitReview(event) {
    event.preventDefault();

    const form = document.getElementById("review-form");
    const message = document.getElementById("review-message");

    const review = {
        name: document.getElementById("review-name").value.trim(),
        rating: Number(document.getElementById("review-rating").value),
        text: document.getElementById("review-text").value.trim()
    };

    if (!review.name || !review.rating || !review.text) {
        message.textContent = "Please complete all review fields.";
        message.hidden = false;
        return;
    }

    try {
        const response = await fetch(API_URL + "/reviews", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(review)
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Your review could not be submitted.");
        }

        form.reset();

        message.textContent = "Thank you. Your review has been submitted.";
        message.hidden = false;

        await loadReviews();
    } catch (error) {
        message.textContent =
            error.message || "Something went wrong. Please try again.";

        message.hidden = false;
    }
}


document.addEventListener("click", function (event) {
    const viewButton = event.target.closest("[data-view-product]");

    if (viewButton) {
        openProduct(viewButton.dataset.viewProduct);
        return;
    }

    const genderButton = event.target.closest("#gender-filters [data-gender]");

    if (genderButton) {
        selectedGender = genderButton.dataset.gender;
        applyFilters();
        return;
    }

    const categoryButton =
        event.target.closest("#category-filters [data-category]");

    if (categoryButton) {
        selectedCategory = categoryButton.dataset.category;
        applyFilters();
        return;
    }

    const bagActionButton = event.target.closest("[data-bag-action]");

    if (bagActionButton) {
        updateBagItem(
            bagActionButton.dataset.bagAction,
            bagActionButton.dataset.id,
            bagActionButton.dataset.size
        );
        return;
    }

    const closeButton = event.target.closest("[data-close-modal]");

    if (closeButton) {
        closeModal(closeButton.dataset.closeModal);
        return;
    }

    if (event.target.id === "product-backdrop") {
        closeModal("product");
    }

    if (event.target.id === "bag-backdrop") {
        closeModal("bag");
    }

    if (event.target.id === "checkout-backdrop") {
        closeModal("checkout");
    }
});


const bagButton = document.getElementById("bag-button");

if (bagButton) {
    bagButton.addEventListener("click", function () {
        renderBag();
        openModal("bag");
    });
}

const addToBagButton = document.getElementById("add-to-bag");

if (addToBagButton) {
    addToBagButton.addEventListener("click", addSelectedProductToBag);
}

const checkoutButton = document.getElementById("checkout-button");

if (checkoutButton) {
    checkoutButton.addEventListener("click", openCheckout);
}

const checkoutForm = document.getElementById("checkout-form");

if (checkoutForm) {
    checkoutForm.addEventListener("submit", submitOrder);
}

const reviewForm = document.getElementById("review-form");

if (reviewForm) {
    reviewForm.addEventListener("submit", submitReview);
}

const menuButton = document.getElementById("menu-button");
const navigation = document.getElementById("main-navigation");

if (menuButton && navigation) {
    menuButton.addEventListener("click", function () {
        navigation.classList.toggle("open");
    });
}


updateBagCount();
loadProducts();
loadReviews();