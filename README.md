# 💳 Billing Desk

A full-stack billing and shop management web application designed to help business owners manage shops, customers, products, staff, transactions, and billing information from a centralized dashboard.

---

## 📌 Project Overview

**Billing Desk** is a web-based business management system built using modern web technologies.

The application allows an owner to:

- Create and manage their account
- Add multiple shops
- Update shop information
- Manage bank and UPI payment details
- Manage customers
- Manage products
- Manage staff
- Track transactions
- Manage billing-related information
- Authenticate securely using JWT
- Store application data in MongoDB

The project follows a **frontend + backend architecture**, where the frontend communicates with a Node.js/Express REST API.

---

# ✨ Features

## 👤 User Authentication

Billing Desk provides authentication functionality for business owners.

### Registration

Users can create an account using:

- Full Name
- Email Address
- Phone Number
- Password
- Confirm Password
- Terms & Conditions

The backend:

1. Validates the submitted information
2. Checks whether the email already exists
3. Hashes the password using bcrypt
4. Creates the user
5. Assigns the `owner` role
6. Activates the account

### Login

Users can log in using:

- Email
- Password

After successful authentication, the backend generates a JWT token.

The token is used to authenticate protected API requests.

---

# 🏪 Shop Management

Owners can create and manage their shops.

Each shop can contain:

### Shop Information

- Shop Name
- Shop Address
- Phone Number
- Email
- GST Number

### Bank Details

- Account Name
- Account Number
- Bank Name
- IFSC Code

### UPI Details

- UPI ID

### Shop Status

A shop can have one of two statuses:

- Active
- Inactive

---

# 👥 Customer Management

The application provides customer management functionality.

Possible customer information includes:

- Customer Name
- Phone Number
- Email
- Address
- Billing information

Customers can be associated with transactions and invoices.

---

# 📦 Product Management

Products can be managed through the Billing Desk backend.

Product management can be used to maintain:

- Product Name
- Product Code
- Category
- Price
- Quantity
- Stock information
- Product status

This provides the foundation for creating bills and tracking inventory.

---

# 👨‍💼 Staff Management

Shop owners can manage staff members.

Staff functionality can include:

- Adding staff
- Viewing staff
- Updating staff
- Removing staff
- Managing staff status
- Assigning staff to shops

The application uses authentication and authorization middleware to control access.

---

# 💰 Transaction Management

Billing Desk provides backend support for transaction management.

Transactions can be used to track business activity such as:

- Sales
- Payments
- Purchases
- Transaction amounts
- Customers
- Products
- Transaction dates

---

# 🔐 Authentication & Authorization

The backend uses **JWT (JSON Web Token)** authentication.

Protected routes require an authorization header:

```text
Authorization: Bearer YOUR_TOKEN