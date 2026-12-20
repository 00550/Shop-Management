
const mongoose = require("mongoose");

// =====================================================
// STOCK MOVEMENT SCHEMA
// =====================================================

const stockMovementSchema = new mongoose.Schema(
    {
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        shop: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Shop",
            required: true
        },

        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true
        },

        transaction: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Transaction",
            default: null
        },

        type: {
            type: String,
            enum: [
                "sale",
                "void_return"
            ],
            required: true
        },

        quantity: {
            type: Number,
            required: true,
            min: 1
        },

        previousStock: {
            type: Number,
            required: true,
            min: 0
        },

        newStock: {
            type: Number,
            required: true,
            min: 0
        },

        actor: {
            type: mongoose.Schema.Types.ObjectId,
            required: true
        },

        actorName: {
            type: String,
            required: true,
            trim: true
        },

        note: {
            type: String,
            default: "",
            trim: true
        }
    },
    {
        timestamps: true
    }
);

// =====================================================
// INDEXES
// =====================================================

stockMovementSchema.index({
    shop: 1,
    createdAt: -1
});

stockMovementSchema.index({
    product: 1,
    createdAt: -1
});

stockMovementSchema.index({
    transaction: 1
});

module.exports = mongoose.model(
    "StockMovement",
    stockMovementSchema
);
