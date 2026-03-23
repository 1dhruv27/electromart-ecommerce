document.addEventListener('DOMContentLoaded', () => {
    const addProductForm = document.getElementById('addProductForm');

    if (addProductForm) {
        addProductForm.addEventListener('submit', async (e) => {
            e.preventDefault(); // Stop the page from reloading instantly

            // 1. Gather all the data from your form inputs
            const newProduct = {
                name: document.getElementById('addName').value,
                category: document.getElementById('addCategory').value,
                description: document.getElementById('addDescription').value,
                price: document.getElementById('addPrice').value,
                stock: document.getElementById('addStock').value,
                image_url: document.getElementById('addImageUrl').value,
                average_rating: 0, // Starts at 0 for a brand new product
                review_count: 0
            };

            try {
                // 2. Send it to our shiny new backend route
                const token = localStorage.getItem('token'); // Get your login token
                const response = await fetch('/api/products/add', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}` // Protect the route!
                    },
                    body: JSON.stringify(newProduct)
                });

                const data = await response.json();

                if (data.success || response.ok) {
                    alert('Product added successfully! 🎉');
                    addProductForm.reset(); // Clear the form so you can add another
                } else {
                    alert('Failed to add product: ' + data.message);
                }
            } catch (error) {
                console.error("Error:", error);
                alert('An error occurred while adding the product.');
            }
        });
    }
});

// --- MANAGE ORDERS FUNCTIONALITY ---
async function fetchAdminOrders() {
    const ordersContainer = document.getElementById('adminOrdersList');
    if (!ordersContainer) return;

    ordersContainer.innerHTML = '<p>Loading orders from database...</p>';

    try {
        const token = localStorage.getItem('token'); // Grab the VIP pass
        const response = await fetch('/api/orders/admin/all', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` // Show the VIP pass!
            }
        });
        const data = await response.json();

        if (data.success) {
            if (data.orders.length === 0) {
                ordersContainer.innerHTML = '<p>No orders placed yet.</p>';
                return;
            }

            // Build the HTML Table
            let tableHTML = `
                <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
                    <tr style="background-color: #f4f7f6; border-bottom: 2px solid #ccc; text-align: left;">
                        <th style="padding: 12px;">Order #</th>
                        <th style="padding: 12px;">Date</th>
                        <th style="padding: 12px;">Total</th>
                        <th style="padding: 12px;">Payment</th>
                        <th style="padding: 12px;">Status</th>
                        <th style="padding: 12px;">Action</th>
                    </tr>
            `;

            data.orders.forEach(order => {
                const orderDate = new Date(order.created_at).toLocaleDateString('en-IN');
                
                // Color-code using 'order_status' instead of 'status'
                let statusColor = '#333';
                if (order.order_status === 'Cancelled') statusColor = 'red';
                if (order.order_status === 'Shipped' || order.order_status === 'Delivered') statusColor = 'green';

                tableHTML += `
                    <tr style="border-bottom: 1px solid #eee;">
                        <td style="padding: 12px; font-weight: bold;">${order.id}</td>
                        <td style="padding: 12px;">${orderDate}</td>
                        <td style="padding: 12px;">₹${order.total_price}</td>
                        <td style="padding: 12px;">${order.payment_method}</td>
                        <td style="padding: 12px; color: ${statusColor}; font-weight: bold;">${order.order_status}</td>
                        <td style="padding: 12px;">
                            ${order.order_status === 'Pending' 
                                // Change this line:
                                ? `<button style="background: #febd69; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-weight: bold;" onclick="window.updateOrderStatus(${order.id}, 'Shipped')">Mark Shipped</button>`
                                : 'No Action Needed'}
                        </td>
                    </tr>
                `;
            });

            tableHTML += '</table>';
            ordersContainer.innerHTML = tableHTML;
        } else {
            ordersContainer.innerHTML = '<p style="color: red;">Failed to load orders.</p>';
        }
    } catch (error) {
        console.error("Error fetching admin orders:", error);
        ordersContainer.innerHTML = '<p style="color: red;">Server connection error.</p>';
    }
}
// --- UPDATE ORDER STATUS ---
window.updateOrderStatus = async function(orderId, newStatus) {
    if (!confirm(`Are you sure you want to mark Order #${orderId} as ${newStatus}?`)) return;

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/orders/admin/${orderId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ status: newStatus })
        });

        const data = await response.json();

        if (data.success || response.ok) {
            alert(`Order #${orderId} is now ${newStatus}! 🚚`);
            fetchAdminOrders(); // Instantly refresh the table!
        } else {
            alert('Could not update order: ' + data.message);
        }
    } catch (error) {
        console.error("Update error:", error);
        alert('An error occurred while updating the order.');
    }
};

// Automatically fetch orders when the page loads!
fetchAdminOrders();//