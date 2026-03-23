document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    
    // Redirect if not logged in
    if (!token) {
        window.location.href = '/login.html';
        return;
    }

    const ordersContainer = document.getElementById('ordersContainer');

    // 1. Fetch Orders from Backend
    async function fetchOrders() {
        try {
            const response = await fetch('/api/orders', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await response.json();

            if (data.success) {
                renderOrders(data.orders);
            } else {
                ordersContainer.innerHTML = `<p style="color: red;">Failed to load orders: ${data.message}</p>`;
            }
        } catch (error) {
            ordersContainer.innerHTML = `<p>Error connecting to server.</p>`;
        }
    }

    // 2. Render Order Cards
    function renderOrders(orders) {
        if (orders.length === 0) {
            ordersContainer.innerHTML = `
                <div style="text-align: center; padding: 40px; background: white; border-radius: 8px; border: 1px solid #ddd;">
                    <h3>Looks like you haven't placed an order yet.</h3>
                    <a href="/index.html" style="display: inline-block; margin-top: 15px; color: #007185; text-decoration: none;">Start Shopping</a>
                </div>
            `;
            return;
        }

        let html = '';
        orders.forEach(order => {
            const date = new Date(order.created_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
            
            // Determine if the order can be cancelled
            const isCancellable = order.order_status === 'Pending' || order.order_status === 'Processing';
            let actionBtnHtml = '';
            
            if (isCancellable) {
                actionBtnHtml = `<button class="cancel-btn danger" onclick="cancelOrder(${order.id})">Cancel Order</button>`;
            } else if (order.order_status === 'Delivered') {
                actionBtnHtml = `<button class="cancel-btn" onclick="window.location.href='/index.html'">Write a Review</button>`;
            }

            html += `
                <div class="order-card">
                    <div class="order-header">
                        <div style="display: flex; gap: 30px;">
                            <div class="order-header-info">ORDER PLACED <span>${date}</span></div>
                            <div class="order-header-info">TOTAL <span>₹${Number(order.total_price).toLocaleString('en-IN')}</span></div>
                        </div>
                        <div class="order-header-info" style="text-align: right;">ORDER # <span>${order.id}</span></div>
                    </div>
                    <div class="order-body">
                        <div>
                            <div class="order-status" style="color: ${getStatusColor(order.order_status)}">${order.order_status}</div>
                            <p style="color: var(--text-muted); font-size: 14px;">Payment Method: ${order.payment_method}</p>
                        </div>
                        <div class="order-actions">
                            ${actionBtnHtml}
                        </div>
                    </div>
                </div>
            `;
        });

        ordersContainer.innerHTML = html;
    }

    // Helper function to color code the statuses
    function getStatusColor(status) {
        switch(status) {
            case 'Pending': case 'Processing': return '#b17a04'; // Orange-ish
            case 'Shipped': return '#007185'; // Blue
            case 'Delivered': return '#007600'; // Green
            case 'Cancelled': case 'Refunded': return '#B12704'; // Red
            default: return '#565959';
        }
    }

    // 3. Handle Order Cancellation
    window.cancelOrder = async function(orderId, paymentMethod) {
        // 1. The custom message you requested!
        let confirmMessage = "Are you sure you want to cancel this order?";
        if (paymentMethod === 'UPI' || paymentMethod === 'Razorpay') {
            confirmMessage += "\n\nSince you paid online, your refund will be processed in 2-3 business days.";
        }

        if (!confirm(confirmMessage)) return;

        try {
            // 2. We use PUT and attach the ID directly to the URL using backticks ( ` )
            const response = await fetch(`/api/orders/cancel/${orderId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}` // Make sure 'token' is defined above this!
                }
            });

            const data = await response.json();

            if (data.success || response.ok) {
                alert('Order cancelled successfully.');
                fetchOrders(); // Refresh the list instantly!
            } else {
                alert('Could not cancel order: ' + data.message);
            }
        } catch (error) {
            console.error("Cancellation error:", error);
            alert('An error occurred while cancelling the order.');
        }
    };

    // Initialize
    fetchOrders();
});