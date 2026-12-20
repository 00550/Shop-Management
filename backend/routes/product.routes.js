
const express = require("express");

const {
    protect,
    ownerOnly,
    requireRole
} = require("../middleware/authMiddleware");

const validate = require("../middleware/validate");

const {
    createProductSchema,
    updateProductSchema
} = require("../validators/product.validator");

const {
    createProductController,
    getShopProductsController,
    updateProductController,
    deleteProductController
} = require("../controllers/product.controller");

const router = express.Router();

// =====================================================
// CREATE PRODUCT
// OWNER ONLY
// =====================================================

router.post(
    "/",
    protect,
    ownerOnly,
    validate(createProductSchema),
    createProductController
);

// =====================================================
// GET PRODUCTS
// OWNER + STAFF
// =====================================================

router.get(
    "/",
    protect,
    requireRole("owner", "staff"),
    getShopProductsController
);

// =====================================================
// UPDATE PRODUCT
// OWNER ONLY
// =====================================================

router.put(
    "/:id",
    protect,
    ownerOnly,
    validate(updateProductSchema),
    updateProductController
);

// =====================================================
// DELETE PRODUCT
// OWNER ONLY
// =====================================================

router.delete(
    "/:id",
    protect,
    ownerOnly,
    deleteProductController
);

module.exports = router;
