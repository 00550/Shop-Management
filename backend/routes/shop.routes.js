
const express = require("express");

const {
    protect,
    ownerOnly,
    requireRole
} = require("../middleware/authMiddleware");

const {
    createShopController,
    getAllShopsController,
    getShopByIdController,
    updateShopController,
    deleteShopController
} = require("../controllers/shop.controller");

const router = express.Router();

// =====================================================
// CREATE SHOP
// OWNER ONLY
// =====================================================

router.post(
    "/",
    protect,
    ownerOnly,
    createShopController
);

// =====================================================
// GET ALL SHOPS
// OWNER ONLY
// =====================================================

router.get(
    "/",
    protect,
    ownerOnly,
    getAllShopsController
);

// =====================================================
// GET SINGLE SHOP
// OWNER ONLY
// =====================================================

router.get(
    "/:id",
    protect,
    requireRole("owner", "staff"),
    getShopByIdController
);

// =====================================================
// UPDATE SHOP
// OWNER ONLY
// =====================================================

router.put(
    "/:id",
    protect,
    ownerOnly,
    updateShopController
);

// =====================================================
// DELETE SHOP
// OWNER ONLY
// =====================================================

router.delete(
    "/:id",
    protect,
    ownerOnly,
    deleteShopController
);

module.exports = router;