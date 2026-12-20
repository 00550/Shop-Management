
const mongoose = require("mongoose");

// =====================================================
// PRODUCT SCHEMA
// =====================================================

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        category: {
            type: String,
            trim: true,
            default: ""
        },

        // ==========================================
        // SELLING PRICE
        // ==========================================

        price: {
            type: Number,
            required: true,
            min: 0
        },

        // ==========================================
        // COST PRICE
        // ==========================================

        costPrice: {
            type: Number,
            default: 0,
            min: 0
        },

        // ==========================================
        // STOCK
        // ==========================================

        stock: {
            type: Number,
            required: true,
            min: 0,
            default: 0
        },

        lowStockThreshold: {
            type: Number,
            default: 5,
            min: 0
        },

        // ==========================================
        // SHOP
        // ==========================================

        shop: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Shop",
            required: true
        },

        // ==========================================
        // OWNER
        // ==========================================

        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true
    }
);

// =====================================================
// INDEXES
// =====================================================

productSchema.index({
    shop: 1,
    owner: 1
});

module.exports = mongoose.model(
    "Product",
    productSchema
);
