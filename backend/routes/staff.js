
const express = require("express");
const bcrypt = require("bcryptjs");

const Staff = require("../models/Staff");
const Shop = require("../models/Shop");

const {
    protect,
    ownerOnly
} = require("../middleware/authMiddleware");

const router = express.Router();


// ======================================
// CREATE STAFF
// POST /api/staff
// ======================================

router.post(
    "/",
    protect,
    ownerOnly,
    async (req, res) => {

        try {

            const {
                name,
                username,
                email,
                phone,
                password,
                shopId
            } = req.body;


            // ==========================================
            // VALIDATION
            // ==========================================

            if (
                !name ||
                !username ||
                !email ||
                !phone ||
                !password ||
                !shopId
            ) {
                return res.status(400).json({
                    message:
                        "Name, username, email, phone, password and shopId are required"
                });
            }


            if (password.length < 8) {
                return res.status(400).json({
                    message:
                        "Password must be at least 8 characters"
                });
            }


            const normalizedUsername =
                username.trim().toLowerCase();

            const normalizedEmail =
                email.trim().toLowerCase();


            if (!normalizedUsername) {
                return res.status(400).json({
                    message: "Username is required"
                });
            }


            if (!normalizedEmail) {
                return res.status(400).json({
                    message: "Email is required"
                });
            }


            // ==========================================
            // CHECK SHOP OWNERSHIP
            // ==========================================

            const shop = await Shop.findOne({
                _id: shopId,
                owner: req.user._id
                });

            if (!shop) {
                return res.status(404).json({
                    message:
                        "Shop not found or unauthorized"
                });
            }


            // ==========================================
            // CHECK USERNAME DUPLICATE
            // ==========================================

            const existingUsername =
                await Staff.findOne({
                    username: normalizedUsername
                });

            if (existingUsername) {
                return res.status(400).json({
                    message:
                        "Staff username already exists"
                });
            }


            // ==========================================
            // CHECK EMAIL DUPLICATE
            // ==========================================

            const existingEmail =
                await Staff.findOne({
                    email: normalizedEmail
                });

            if (existingEmail) {
                return res.status(400).json({
                    message:
                        "Staff email already exists"
                });
            }


            // ==========================================
            // HASH PASSWORD
            // ==========================================

            const hashedPassword =
                await bcrypt.hash(password, 10);


            // ==========================================
            // CREATE STAFF
            // ==========================================

            const staff = await Staff.create({

                name: name.trim(),

                username:
                    normalizedUsername,

                email:
                    normalizedEmail,

                phone:
                    phone.trim(),

                password:
                    hashedPassword,

                ownerId:
                    req.user._id,

                shopId,

                role: "staff",

                status: "active"
            });


            // ==========================================
            // RESPONSE
            // NEVER RETURN PASSWORD
            // ==========================================

            return res.status(201).json({
                message:
                    "Staff account created successfully",

                staff: {
                    id: staff._id,
                    name: staff.name,
                    username: staff.username,
                    email: staff.email,
                    phone: staff.phone,
                    role: staff.role,
                    shopId: staff.shopId,
                    status: staff.status
                }
            });

        } catch (error) {

            console.error(
                "Create staff error:",
                error
            );

            return res.status(500).json({
                message: "Server error"
            });
        }
    }
);


// ======================================
// GET OWNER'S STAFF
// GET /api/staff
// ======================================

router.get(
    "/",
    protect,
    ownerOnly,
    async (req, res) => {

        try {

            const staff = await Staff.find({
                ownerId: req.user._id
            })
                .select("-password")
                .populate(
                    "shopId",
                    "shopName"
                );

            return res.json({
                count: staff.length,
                staff
            });

        } catch (error) {

            console.error(
                "Get staff error:",
                error
            );

            return res.status(500).json({
                message: "Server error"
            });
        }
    }
);


// ======================================
// DEACTIVATE STAFF
// PATCH /api/staff/:id/deactivate
// ======================================

router.patch(
    "/:id/deactivate",
    protect,
    ownerOnly,
    async (req, res) => {

        try {

            const staff =
                await Staff.findOneAndUpdate(
                    {
                        _id: req.params.id,
                        ownerId: req.user._id
                    },
                    {
                        $set: {
                            status: "inactive"
                        }
                    },
                    {
                        new: true
                    }
                ).select("-password");

            if (!staff) {
                return res.status(404).json({
                    message:
                        "Staff not found"
                });
            }

            return res.json({
                message:
                    "Staff account deactivated",
                staff
            });

        } catch (error) {

            console.error(
                "Deactivate staff error:",
                error
            );

            return res.status(500).json({
                message: "Server error"
            });
        }
    }
);


// ======================================
// RESET STAFF PASSWORD
// PATCH /api/staff/:id/password
// ======================================

router.patch(
    "/:id/password",
    protect,
    ownerOnly,
    async (req, res) => {

        try {

            const { password } = req.body;

            if (!password) {
                return res.status(400).json({
                    message:
                        "New password is required"
                });
            }


            if (password.length < 8) {
                return res.status(400).json({
                    message:
                        "Password must be at least 8 characters"
                });
            }


            const staff =
                await Staff.findOne({
                    _id: req.params.id,
                    ownerId: req.user._id
                }).select("+password");

            if (!staff) {
                return res.status(404).json({
                    message:
                        "Staff not found"
                });
            }


            const hashedPassword =
                await bcrypt.hash(password, 10);

            staff.password =
                hashedPassword;

            await staff.save();


            return res.json({
                message:
                    "Staff password reset successfully"
            });

        } catch (error) {

            console.error(
                "Reset staff password error:",
                error
            );

            return res.status(500).json({
                message: "Server error"
            });
        }
    }
);


module.exports = router;
