
const express = require("express");

const {
    protect,
    ownerOnly,
    requireRole
} = require("../middleware/authMiddleware");

const {
    createCustomerController,
    getCustomersController,
    getCustomerByIdController,
    updateCustomerController,
    deleteCustomerController
} = require("../controllers/customer.controller");

const router = express.Router();

// =====================================================
// CREATE CUSTOMER
// OWNER + STAFF
// =====================================================

router.post(
    "/",
    protect,
    requireRole("owner", "staff"),
    createCustomerController
);

// =====================================================
// GET ALL CUSTOMERS
// OWNER + STAFF
// =====================================================

router.get(
    "/",
    protect,
    requireRole("owner", "staff"),
    getCustomersController
);

// =====================================================
// GET SINGLE CUSTOMER
// OWNER + STAFF
// =====================================================

router.get(
    "/:id",
    protect,
    requireRole("owner", "staff"),
    getCustomerByIdController
);

// =====================================================
// UPDATE CUSTOMER
// OWNER ONLY
// =====================================================

router.put(
    "/:id",
    protect,
    ownerOnly,
    updateCustomerController
);

// =====================================================
// DELETE CUSTOMER
// OWNER ONLY
// =====================================================

router.delete(
    "/:id",
    protect,
    ownerOnly,
    deleteCustomerController
);

module.exports = router;
