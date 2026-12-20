
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

require("dotenv").config();

const env = require("./config/env");
const connectDB = require("./config/db");
const errorHandler = require("./middleware/errorHandler");

// =====================================================
// ROUTES
// =====================================================

const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user");
const shopRoutes = require("./routes/shop.routes");
const staffRoutes = require("./routes/staff");
const transactionRoutes = require("./routes/transactions");
const productRoutes = require("./routes/product.routes");
const customerRoutes = require("./routes/customer.routes");
const auditRoutes = require("./routes/audit.routes");

// =====================================================
// APP
// =====================================================

const app = express();

// Application runs behind a proxy.
app.set("trust proxy", 1);

// =====================================================
// SECURITY
// =====================================================

app.use(helmet());

// =====================================================
// CORS
// =====================================================

const allowedOrigins = (
    process.env.ALLOWED_ORIGINS || ""
)
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {

            // Allow Postman and curl requests.
            if (!origin) {
                return callback(null, true);
            }

            if (allowedOrigins.includes(origin)) {
                return callback(null, true);
            }

            const error = new Error("CORS origin not allowed");
            error.statusCode = 403;

            return callback(error);
        }
    })
);

// =====================================================
// RATE LIMITING
// =====================================================

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        message: "Too many requests, please try again later"
    }
});

app.use("/api", apiLimiter);

// =====================================================
// BODY PARSING
// =====================================================

app.use(express.json());

// =====================================================
// BASIC ROUTES
// =====================================================

app.get("/health", (req, res) => {
    res.json({
        status: "ok"
    });
});

app.get("/", (req, res) => {
    res.json({
        message: "Billing Desk Backend is running"
    });
});

// =====================================================
// API ROUTES
// =====================================================

app.use("/api/auth", authRoutes);

app.use("/api/user", userRoutes);

app.use("/api/shop", shopRoutes);

app.use("/api/staff", staffRoutes);

// Product routes
app.use("/api/products", productRoutes);

// Transaction routes
app.use("/api/transactions", transactionRoutes);

// Customer routes
app.use("/api/customers", customerRoutes);

// Audit routes
app.use("/api/audit", auditRoutes);

// =====================================================
// 404 HANDLER
// =====================================================

app.use((req, res) => {
    res.status(404).json({
        message: "Route not found"
    });
});

// =====================================================
// CENTRAL ERROR HANDLER
// =====================================================

app.use(errorHandler);

// =====================================================
// SERVER STARTUP
// =====================================================

connectDB()
    .then(() => {
        app.listen(env.PORT, () => {
            console.log(
                `Server running on port ${env.PORT}`
            );
        });
    })
    .catch((error) => {
        console.error("Database connection failed:", error);
        process.exit(1);
    });

module.exports = app;
