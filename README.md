# ⚡ ElectroMart - Full Stack E-Commerce Platform

A fully functional, full-stack e-commerce web application built from scratch. ElectroMart allows users to browse products, filter by category and price, manage their shopping carts, securely check out, and track their order history. It also includes a protected Admin Dashboard for inventory and order management.

## 🚀 Features
* **Dynamic Product Catalog:** Products are fetched dynamically from a MySQL database.
* **Advanced Search & Filtering:** Filter products by categories (e.g., TVs, Fans, LED Lights) and price ranges.
* **Shopping Cart:** Add, remove, and update quantities of items before checkout.
* **User Authentication:** Secure signup and login system using JWT and password hashing.
* **Order Tracking:** Logged-in users can view their past orders and current delivery status.
* **Admin Dashboard:** A protected route for store owners to add new products and update order statuses.

## 🛠️ Tech Stack
* **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+), FontAwesome
* **Backend:** Node.js, Express.js
* **Database:** MySQL
* **Authentication:** JWT (JSON Web Tokens), bcrypt (Password Hashing)

## ⚙️ Local Setup Instructions
Want to run this project on your own machine? Follow these steps:

1. **Clone the repository:**
   `git clone https://github.com/1dhruv27/electromart-ecommerce.git`
2. **Install dependencies:**
   `npm install`
3. **Database Setup:**
   * Create a local MySQL database.
   * Run the SQL scripts to create the `users`, `products`, `cart`, and `orders` tables.
4. **Environment Variables:**
   * Create a `.env` file in the root directory with your DB credentials and JWT secret.
5. **Start the server:**
   `node server.js`