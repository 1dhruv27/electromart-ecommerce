document.addEventListener('DOMContentLoaded', () => {

    // --- 1. Fetch & Render Products ---
    const productGrid = document.getElementById('productGrid');

    async function loadProducts(queryString = '') {
        if (!productGrid) return;
        productGrid.innerHTML = '<p style="text-align: center; padding: 40px; grid-column: 1/-1;">Loading products...</p>';

        try {
            const response = await fetch(`/api/products${queryString}`);
            const data = await response.json();

            if (data.success) {
                renderProducts(data.products);
            } else {
                productGrid.innerHTML = '<p style="color: red; text-align: center; grid-column: 1/-1;">Failed to load products.</p>';
            }
        } catch (error) {
            console.error("Error fetching products:", error);
            productGrid.innerHTML = '<p style="text-align: center; grid-column: 1/-1;">Error connecting to server.</p>';
        }
    }

    function renderProducts(productsToRender) {
        if (!productGrid) return;
        productGrid.innerHTML = '';

        if (productsToRender.length === 0) {
            productGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 40px;">No products found matching your filters.</p>';
            return;
        }

        productsToRender.forEach(product => {
            const rating = product.average_rating || 0;
            const fullStars = Math.floor(rating);
            const hasHalfStar = rating % 1 !== 0;
            let starsHTML = '';
            for(let i=0; i<fullStars; i++) starsHTML += '<i class="fa-solid fa-star"></i>';
            if(hasHalfStar) starsHTML += '<i class="fa-solid fa-star-half-stroke"></i>';
            const emptyStars = 5 - Math.ceil(rating);
            for(let i=0; i<emptyStars; i++) starsHTML += '<i class="fa-regular fa-star"></i>';

            const formattedPrice = Number(product.price).toLocaleString('en-IN');
            const imageUrl = product.image_url || 'https://images.unsplash.com/photo-1618354691792-d1d42acfd860?auto=format&fit=crop&q=80&w=300';
            
            // Safe name to prevent HTML breaking
            // Safe name to prevent HTML breaking (handles quotes, slashes, and hidden newlines!)
            const safeName = product.name
                .replace(/\\/g, '\\\\')    // Escape backslashes
                .replace(/'/g, "\\'")      // Escape single quotes for JS
                .replace(/"/g, '&quot;')   // Escape double quotes for HTML
                .replace(/\n/g, ' ')       // Turn hidden newlines into normal spaces
                .replace(/\r/g, '');       // Remove hidden carriage returns

            const productCard = document.createElement('div');
            productCard.className = 'product-card';
            
            productCard.innerHTML = `
                <a href="/product.html?id=${product.id}" style="text-decoration: none; color: inherit; display: flex; flex-direction: column; flex-grow: 1;">
                    <div class="product-image-container">
                        <img src="${imageUrl}" alt="${safeName}">
                    </div>
                    <div class="product-details">
                        <h4 class="product-title">${product.name}</h4>
                        <div class="product-rating" style="color: #ffa41c;">
                            ${starsHTML}
                            <span class="rating-count" style="color: #007185;">(${product.review_count || 0})</span>
                        </div>
                        <div class="product-price">
                            <span class="currency">₹</span><span class="amount">${formattedPrice}</span>
                        </div>
                        <p class="delivery-info">FREE Delivery</p>
                    </div>
                </a>
                <div style="padding: 0 15px 15px;">
                    <button class="add-to-cart-btn" onclick="window.addToCart(${product.id}, '${safeName}', ${product.price}, '${imageUrl}')">Add to Cart</button>
                </div>
            `;
            productGrid.appendChild(productCard);
        });
    }
    // --- 2. Search & Filter Logic ---
    function applyFilters() {
        console.log("Applying filters...");
        
        const searchInput = document.querySelector('.search-input');
        const searchVal = searchInput ? searchInput.value : '';

        // Read sidebar checkboxes, but purposely ignore any that just say "all"
        const checkboxes = document.querySelectorAll('.sidebar-category-cb:checked');
        const checkedValues = Array.from(checkboxes)
                                .map(cb => cb.value)
                                .filter(val => val !== 'all' && val !== 'All'); // Ignore 'All'

        let categoryVal = 'all';

        if (checkedValues.length > 0) {
            // Sidebar is being actively used for specific categories
            categoryVal = checkedValues.join(',');
        } else {
            // Fall back to top dropdown!
            const topCategory = document.querySelector('.search-category');
            if (topCategory) categoryVal = topCategory.value;
        }

        const priceRange = document.getElementById('priceRange');
        const maxPriceVal = priceRange ? priceRange.value : '';

        const params = new URLSearchParams();
        if (searchVal) params.append('search', searchVal);
        if (categoryVal && categoryVal !== 'all' && categoryVal !== 'All') params.append('category', categoryVal);
        if (maxPriceVal && maxPriceVal < 100000) params.append('maxPrice', maxPriceVal);

        const finalQuery = `?${params.toString()}`;
        console.log("Fetching Data:", finalQuery); // This should now say ?category=LED+Lights !
        loadProducts(finalQuery);
    }

    // --- 3. Attach Event Listeners ---
    const searchBtn = document.querySelector('.search-btn');
    if (searchBtn) searchBtn.addEventListener('click', applyFilters);

    const searchInput = document.querySelector('.search-input');
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') applyFilters();
        });
    }

    const searchCategory = document.querySelector('.search-category');
    if (searchCategory) searchCategory.addEventListener('change', applyFilters);

    const sidebarCheckboxes = document.querySelectorAll('.sidebar-category-cb');
    sidebarCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', () => {
            console.log("Sidebar Checkbox clicked!");
            applyFilters();
        });
    });

    const priceRange = document.getElementById('priceRange');
    const priceDisplay = document.getElementById('priceDisplay');
    if (priceRange && priceDisplay) {
        priceRange.addEventListener('input', (e) => {
            priceDisplay.textContent = Number(e.target.value).toLocaleString('en-IN');
        });
        priceRange.addEventListener('change', applyFilters);
    }

    // --- 4. Cart State Management (Attached to Window for HTML onClick) ---
    let cart = JSON.parse(localStorage.getItem('electroMartCart')) || [];

    function updateCartCount() {
        const cartCountElement = document.querySelector('.cart-count');
        if (cartCountElement) {
            cartCountElement.textContent = cart.reduce((total, item) => total + item.quantity, 0);
        }
    }

    window.addToCart = function(id, name, price, image) {
        const existingItem = cart.find(item => item.id === id);
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            cart.push({ id, name, price, image, quantity: 1 });
        }
        localStorage.setItem('electroMartCart', JSON.stringify(cart));
        updateCartCount();
        showToast(`${name.substring(0, 20)}... added to cart!`);
    };

    function showToast(message) {
        const existingToast = document.querySelector('.toast-notification');
        if (existingToast) existingToast.remove();
        const toast = document.createElement('div');
        toast.className = 'toast-notification';
        toast.textContent = message;
        Object.assign(toast.style, {
            position: 'fixed', bottom: '20px', right: '20px',
            backgroundColor: '#232f3e', color: 'white', padding: '15px 25px',
            borderRadius: '4px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            zIndex: '1000', transition: 'opacity 0.3s ease'
        });
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // --- 5. Cart Page Logic ---
    window.renderCartPage = function() {
        const cartContainer = document.getElementById('cartItemsContainer');
        if (!cartContainer) return;

        cart = JSON.parse(localStorage.getItem('electroMartCart')) || [];
        updateCartCount();

        if (cart.length === 0) {
            cartContainer.innerHTML = `
                <p class="empty-cart-msg">Your ElectroMart Cart is empty.</p>
                <a href="/index.html" style="color: #007185; text-decoration: none;">Continue shopping</a>
            `;
            window.updateOrderSummary();
            return;
        }

        cartContainer.innerHTML = '';
        cart.forEach(item => {
            const itemElement = document.createElement('div');
            itemElement.className = 'cart-item';
            itemElement.innerHTML = `
                <div class="cart-item-info">
                    <img src="${item.image}" alt="${item.name}" class="cart-item-img">
                    <div class="cart-item-details">
                        <h4>${item.name}</h4>
                        <button class="cart-item-action" onclick="window.removeFromCart(${item.id})">Delete</button>
                    </div>
                </div>
                <div class="cart-item-price">₹${item.price.toLocaleString('en-IN')}</div>
                <div class="cart-qty-controls">
                    <button class="qty-btn" onclick="window.updateQuantity(${item.id}, -1)">-</button>
                    <span>${item.quantity}</span>
                    <button class="qty-btn" onclick="window.updateQuantity(${item.id}, 1)">+</button>
                </div>
            `;
            cartContainer.appendChild(itemElement);
        });
        window.updateOrderSummary();
    };

    window.updateQuantity = function(productId, change) {
        const itemIndex = cart.findIndex(item => item.id === productId);
        if (itemIndex > -1) {
            cart[itemIndex].quantity += change;
            if (cart[itemIndex].quantity <= 0) cart.splice(itemIndex, 1);
            localStorage.setItem('electroMartCart', JSON.stringify(cart));
            window.renderCartPage();
        }
    };

    window.removeFromCart = function(productId) {
        cart = cart.filter(item => item.id !== productId);
        localStorage.setItem('electroMartCart', JSON.stringify(cart));
        window.renderCartPage();
    };

    window.updateOrderSummary = function() {
        const subtotalElement = document.getElementById('summarySubtotal');
        const totalElement = document.getElementById('summaryTotal');
        if (!subtotalElement || !totalElement) return;

        const totalAmount = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
        const formattedTotal = totalAmount.toLocaleString('en-IN');
        subtotalElement.textContent = `₹${formattedTotal}`;
        totalElement.textContent = `₹${formattedTotal}`;
    };

    window.proceedToCheckout = function() {
        if (cart.length === 0) {
            alert("Your cart is empty! Add some products before checking out.");
            return;
        }
        
        // Redirect the user to the checkout page
        window.location.href = '/checkout.html';
    };

    // --- 6. Auth Logic ---
    function updateNavbar() {
        const userString = localStorage.getItem('user');
        const token = localStorage.getItem('token');
        
        const userAccountLink = document.getElementById('userAccountLink');
        const navGreeting = document.getElementById('navGreeting');
        const navAccountText = document.getElementById('navAccountText');
        const logoutBtn = document.getElementById('logoutBtn');

        if (userString && token) {
            const user = JSON.parse(userString);
            const firstName = user.name.split(' ')[0]; 
            if (navGreeting) navGreeting.textContent = `Hello, ${firstName}`;
            if (navAccountText) navAccountText.textContent = 'My Account';
            if (userAccountLink) userAccountLink.href = '/orders.html'; 
            if (logoutBtn) logoutBtn.style.display = 'flex'; 
        } else {
            if (navGreeting) navGreeting.textContent = 'Hello, Sign in';
            if (navAccountText) navAccountText.textContent = 'Account & Lists';
            if (userAccountLink) userAccountLink.href = '/login.html';
            if (logoutBtn) logoutBtn.style.display = 'none';
        }
    }

    window.logoutUser = function(event) {
        if (event) event.preventDefault();
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/index.html';
    };

    // --- 7. Page Load & Sync Initialization ---
    updateNavbar();
    updateCartCount();
    
    // Initial fetch for Home Page
    if (document.getElementById('productGrid')) {
        applyFilters(); 
    }
    
    // Initial fetch for Cart Page
    if (document.getElementById('cartItemsContainer')) {
        window.renderCartPage();
    }

    window.addEventListener('pageshow', () => {
        cart = JSON.parse(localStorage.getItem('electroMartCart')) || [];
        updateCartCount();
    });

    window.addEventListener('storage', (e) => {
        if (e.key === 'electroMartCart') {
            cart = JSON.parse(e.newValue) || [];
            updateCartCount();
            if (document.getElementById('cartItemsContainer')) window.renderCartPage();
        }
    });

}); // End of DOMContentLoaded