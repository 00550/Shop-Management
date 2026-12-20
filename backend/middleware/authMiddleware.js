const jwt = require("jsonwebtoken");

const User = require("../models/User");
const Staff = require("../models/Staff");

const {
    requireRole
} = require("./role");


// ======================================
// PROTECT
// Authenticate owner OR staff
// ======================================

const protect = async (req, res, next) => {

    try {

        const authHeader =
            req.headers.authorization;

        if (
            !authHeader ||
            !authHeader.startsWith("Bearer ")
        ) {
            return res.status(401).json({
                message: "Authentication required"
            });
        }


        const token =
            authHeader.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                message: "Authentication required"
            });
        }


        // ==========================================
        // VERIFY JWT
        // ==========================================

        const decoded =
            jwt.verify(
                token,
                process.env.JWT_SECRET
            );


        // ==========================================
        // STAFF TOKEN
        // ==========================================

        if (decoded.role === "staff") {

            const staff =
                await Staff.findById(
                    decoded.userId
                ).select("-password");


            if (!staff) {
                return res.status(401).json({
                    message: "Staff account not found"
                });
            }


            // Check current account status
            // on every request

            if (staff.status !== "active") {
                return res.status(403).json({
                    message:
                        "Staff account is inactive"
                });
            }


            // ======================================
            // VERIFY OWNER ASSIGNMENT
            // ======================================

            if (
                !decoded.ownerId ||
                String(staff.ownerId) !==
                String(decoded.ownerId)
            ) {
                return res.status(401).json({
                    message: "Invalid staff token"
                });
            }


            // ======================================
            // VERIFY SHOP ASSIGNMENT
            // ======================================

            if (
                !decoded.shopId ||
                String(staff.shopId) !==
                String(decoded.shopId)
            ) {
                return res.status(401).json({
                    message: "Invalid staff token"
                });
            }


            // ======================================
            // BUILD STAFF USER
            // ======================================

            req.user = {
                _id: staff._id,
                name: staff.name,
                username: staff.username,
                email: staff.email,
                phone: staff.phone,
                role: "staff",
                ownerId: staff.ownerId,
                shopId: staff.shopId,
                status: staff.status
            };


            return next();
        }


        // ==========================================
        // OWNER TOKEN
        // ==========================================

        if (decoded.role !== "owner") {
            return res.status(403).json({
                message: "Invalid user role"
            });
        }


        const user =
            await User.findById(
                decoded.userId
            ).select("-password");


        if (!user) {
            return res.status(401).json({
                message: "User not found"
            });
        }


        // Check current owner status
        // on every request

        if (user.status !== "active") {
            return res.status(403).json({
                message:
                    "Account is inactive"
            });
        }


        // ==========================================
        // VERIFY DATABASE ROLE
        // ==========================================

        if (user.role !== "owner") {
            return res.status(403).json({
                message: "Invalid user role"
            });
        }


        req.user = user;

        return next();

    } catch (error) {

        console.error(
            "Authentication error:",
            error.message
        );

        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
};


// ======================================
// OWNER ONLY
// ======================================

const ownerOnly =
    requireRole("owner");


// ======================================
// STAFF ONLY
// ======================================

const staffOnly =
    requireRole("staff");


// ======================================
// EXPORTS
// ======================================

module.exports = {
    protect,
    requireRole,
    ownerOnly,
    staffOnly
};
