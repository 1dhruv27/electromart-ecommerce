document.addEventListener('DOMContentLoaded', () => {
    // 1. Check Authentication
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));
    if (!token) {
        alert("Please log in to proceed to checkout.");
        window.location.href = '/login.html';
        return;
    }

    // 2. Load Cart Data for Summary
    const cart = JSON.parse(localStorage.getItem('electroMartCart')) || [];
    if (cart.length === 0) {
        window.location.href = '/cart.html';
        return;
    }

    let totalAmount = 0;
    const itemsList = document.getElementById('checkoutItemsList');
    
    cart.forEach(item => {
        totalAmount += (item.price * item.quantity);
        itemsList.innerHTML += `<div style="display:flex; justify-content:space-between; margin-bottom:8px;">
            <span>${item.quantity}x ${item.name.substring(0, 20)}...</span>
            <span>₹${(item.price * item.quantity).toLocaleString('en-IN')}</span>
        </div>`;
    });

    document.getElementById('checkoutSubtotal').textContent = `₹${totalAmount.toLocaleString('en-IN')}`;
    document.getElementById('checkoutTotal').textContent = `₹${totalAmount.toLocaleString('en-IN')}`;

    // 3. Handle Form Submission
    const checkoutForm = document.getElementById('checkoutForm');
    
    checkoutForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Gather Address Data
        const addressData = {
            full_name: document.getElementById('fullName').value,
            phone: document.getElementById('phone').value,
            address_line: document.getElementById('addressLine').value,
            city: document.getElementById('city').value,
            state: document.getElementById('state').value,
            pincode: document.getElementById('pincode').value
        };

        const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;

        try {
            // First, save the address and create the order on our backend
            const orderRes = await fetch('/api/payment/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    amount: totalAmount,
                    payment_method: paymentMethod,
                    address: addressData,
                    cartItems: cart // Send cart items to save in order_items table
                })
            });

            const orderData = await orderRes.json();

            if (!orderData.success) {
                alert("Error creating order: " + orderData.message);
                return;
            }

            // 4. Handle Payment Flow
            if (paymentMethod === 'COD') {
                // COD is successful immediately (NOW EXPLICITLY SENDS 'COD')
                completeOrderSuccess('COD'); 
            } else if (paymentMethod === 'UPI') {
                // Trigger Razorpay Window
                const options = {
                    key: "rzp_test_SR5qvquBbyLEFN", 
                    amount: orderData.amount,             
                    currency: "INR",
                    name: "ElectroMart",
                    description: "Order Payment",
                    order_id: orderData.orderId,          
                    handler: async function (response) {
                        // Send verification to backend
                        const verifyRes = await fetch('/api/payment/verify', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${token}`
                            },
                            body: JSON.stringify({
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                                internal_order_id: orderData.internalOrderId
                            })
                        });

                        const verifyData = await verifyRes.json();
                        if (verifyData.success) {
                            // PAYMENT VERIFIED (NOW EXPLICITLY SENDS 'UPI')
                            completeOrderSuccess('UPI'); 
                        } else {
                            alert("Payment verification failed!");
                        }
                    },
                    prefill: {
                        name: user.name,
                        email: user.email,
                        contact: addressData.phone
                    },
                    theme: { color: "#232f3e" }
                };

                const rzp = new Razorpay(options);
                rzp.open();
            }

        } catch (error) {
            console.error("Checkout error:", error);
            alert("An error occurred processing your checkout.");
        }
    });

    // Upgraded function to save the order to MySQL
    async function completeOrderSuccess(paymentMethodUsed) {
        try {
            // 1. Grab the cart data before we delete it
            const cartItems = JSON.parse(localStorage.getItem('electroMartCart')) || [];
            if (cartItems.length === 0) {
                window.location.href = '/orders.html';
                return;
            }

            // Calculate total price
            const total_price = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            const token = localStorage.getItem('token');

            // 2. Send the cart to our backend to save in MySQL
            const saveRes = await fetch('/api/orders/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    // Send the actual form data instead of hardcoding address_id: 1
                    address: {
                        full_name: document.getElementById('fullName').value,
                        phone: document.getElementById('phone').value,
                        address_line: document.getElementById('addressLine').value,
                        city: document.getElementById('city').value,
                        state: document.getElementById('state').value,
                        pincode: document.getElementById('pincode').value
                    },
                    total_price: total_price,
                    payment_method: paymentMethodUsed,
                    cartItems: cartItems
                })
            });

            const saveData = await saveRes.json();

            // 3. Only clear the cart if the database successfully saved it
            if (saveData.success) {
                localStorage.removeItem('electroMartCart');
                alert("Order placed and saved to database successfully!");
                window.location.href = '/orders.html';
            } else {
                console.error("Database Save Error:", saveData);
                alert("Payment succeeded, but we couldn't save the order to the database.");
            }
        } catch (error) {
            console.error("Order Creation Error:", error);
            alert("Something went wrong finalizing your order.");
        }
    }
});