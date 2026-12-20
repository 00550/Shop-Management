
const express = require("express");

const {
    protect,
    ownerOnly
} = require("../middleware/authMiddleware");

const router = express.Router();

// =====================================================
// PROFILE
// OWNER ONLY
// =====================================================

router.get(
    "/profile",
    protect,
    ownerOnly,
    (req, res) => {

        return res.json({
            message: "Authenticated successfully",
            user: req.user
        });
    }
);

// =====================================================
// OWNER DASHBOARD
// OWNER ONLY
// =====================================================

router.get(
    "/owner-dashboard",
    protect,
    ownerOnly,
    (req, res) => {

        return res.json({
            message: "Welcome to Owner Dashboard",
            owner: req.user
        });
    }
);

module.exports = router;
