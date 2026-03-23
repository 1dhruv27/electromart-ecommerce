document.addEventListener('DOMContentLoaded', () => {
    // 1. Get Product ID from URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');

    if (!productId) {
        document.querySelector('.main-container').innerHTML = '<h2>Product not found.</h2>';
        return;
    }

    const token = localStorage.getItem('token');
    let currentProduct = null;

    // 2. Fetch Product Data
    async function loadProductDetails() {
        try {
            const response = await fetch(`/api/products/${productId}`);
            const data = await response.json();

            if (data.success) {
                currentProduct = data.product;
                renderProduct(data.product);
                renderReviews(data.reviews, data.product.average_rating, data.product.review_count);
            } else {
                document.querySelector('.main-container').innerHTML = '<h2>Product not found.</h2>';
            }
        } catch (error) {
            console.error("Error fetching product:", error);
        }
    }

    // 3. Render Product Info
    function renderProduct(product) {
        document.getElementById('prodName').textContent = product.name;
        document.getElementById('prodPrice').textContent = Number(product.price).toLocaleString('en-IN');
        document.getElementById('prodDesc').textContent = product.description || "No description available.";
        
        // Handle image placeholder if none exists
        const imgEl = document.getElementById('prodImage');
        imgEl.src = product.image_url || 'https://images.unsplash.com/photo-1618354691792-d1d42acfd860?auto=format&fit=crop&q=80&w=400';
        
        // Stock Status
        const stockEl = document.getElementById('prodStock');
        if (product.stock > 0) {
            stockEl.textContent = 'In Stock';
            stockEl.style.color = '#007600';
        } else {
            stockEl.textContent = 'Out of Stock';
            stockEl.style.color = '#B12704';
            document.getElementById('addToCartBtn').disabled = true;
            document.getElementById('addToCartBtn').style.opacity = '0.5';
        }

        // Add to Cart Event Listener
        document.getElementById('addToCartBtn').addEventListener('click', () => {
            const qty = parseInt(document.getElementById('qtyInput').value) || 1;
            // Using the global addToCart from app.js if we were saving to localstorage, 
            // but since we upgraded to database cart, we do an API call:
            addToDatabaseCart(product.id, qty);
        });
    }

    // API call to add to the backend cart
    async function addToDatabaseCart(id, quantity) {
        if (!token) {
            alert('Please log in to add items to your cart.');
            window.location.href = '/login.html';
            return;
        }

        try {
            const res = await fetch('/api/cart/add', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}` 
                },
                body: JSON.stringify({ product_id: id, quantity })
            });
            const data = await res.json();
            
            if (data.success) {
                alert('Added to cart successfully!');
                // Optionally trigger a cart refresh here
            } else {
                alert('Error adding to cart: ' + data.message);
            }
        } catch (error) {
            console.error(error);
        }
    }

    // 4. Render Reviews
    function renderReviews(reviews, avgRating, totalReviews) {
        // Update top summary
        document.getElementById('prodReviewCount').textContent = `(${totalReviews || 0} ratings)`;
        document.getElementById('prodStars').innerHTML = generateStarsHTML(avgRating || 0);

        const listContainer = document.getElementById('reviewsList');
        
        if (!reviews || reviews.length === 0) {
            listContainer.innerHTML = '<p style="color: var(--text-muted);">No reviews yet. Be the first to review!</p>';
            return;
        }

        let html = '';
        reviews.forEach(review => {
            const date = new Date(review.created_at).toLocaleDateString('en-IN');
            html += `
                <div class="review-item">
                    <div class="review-item-header">
                        <div style="width: 30px; height: 30px; background: #e3e6e6; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; color: #555;">
                            ${review.reviewer_name.charAt(0).toUpperCase()}
                        </div>
                        <span class="name">${review.reviewer_name}</span>
                    </div>
                    <div style="color: #ffa41c; font-size: 13px;">${generateStarsHTML(review.rating)}</div>
                    <div class="review-item-text">${review.comment}</div>
                    <div class="review-item-header"><span class="date">Reviewed on ${date}</span></div>
                </div>
            `;
        });
        listContainer.innerHTML = html;
    }

    // Helper for Star Icons
    function generateStarsHTML(rating) {
        const fullStars = Math.floor(rating);
        const hasHalf = rating % 1 !== 0;
        let html = '';
        for(let i=0; i<fullStars; i++) html += '<i class="fa-solid fa-star"></i>';
        if(hasHalf) html += '<i class="fa-solid fa-star-half-stroke"></i>';
        const emptyStars = 5 - Math.ceil(rating);
        for(let i=0; i<emptyStars; i++) html += '<i class="fa-regular fa-star"></i>';
        return html;
    }

    // 5. Handle Review Submission
    document.getElementById('reviewForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (!token) {
            alert('Please log in to submit a review.');
            window.location.href = '/login.html';
            return;
        }

        const rating = document.getElementById('reviewRating').value;
        const comment = document.getElementById('reviewComment').value;

        try {
            const res = await fetch('/api/reviews/add', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}` 
                },
                body: JSON.stringify({ product_id: productId, rating, comment })
            });
            const data = await res.json();
            
            if (data.success) {
                alert('Review submitted successfully!');
                document.getElementById('reviewComment').value = '';
                loadProductDetails(); // Reload page data to show new review
            } else {
                alert(data.message); // Might be "You already reviewed this product"
            }
        } catch (error) {
            console.error(error);
        }
    });

    // Initialize
    loadProductDetails();
});