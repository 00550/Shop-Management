
const mongoose = require("mongoose");

// =====================================================
// TRANSACTION SCHEMA
// =====================================================

const transactionSchema = new mongoose.Schema(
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

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            required: true
        },

        // ==========================================
        // INVOICE
        // ==========================================

        invoiceNumber: {
            type: String,
            required: true,
            trim: true
        },

        // Selected invoice date and time
        billDate: {
            type: Date,
            required: true,
            default: Date.now
        },

        // ==========================================
        // CUSTOMER
        // ==========================================

        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Customer",
            default: null
        },

        customerName: {
            type: String,
            default: "Walk-in Customer",
            trim: true
        },

        customerPhone: {
            type: String,
            trim: true,
            default: ""
        },

        // ==========================================
        // BILL ITEMS
        // ==========================================

        items: [
            {
                product: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "Product",
                    required: true
                },

                productName: {
                    type: String,
                    required: true,
                    trim: true
                },

                quantity: {
                    type: Number,
                    required: true,
                    min: 1
                },

                price: {
                    type: Number,
                    required: true,
                    min: 0
                },

                costPrice: {
                    type: Number,
                    default: 0,
                    min: 0
                },

                total: {
                    type: Number,
                    required: true,
                    min: 0
                }
            }
        ],

        // ==========================================
        // BILL CALCULATION
        // ==========================================

        subtotal: {
            type: Number,
            required: true,
            min: 0
        },

        discount: {
            type: Number,
            default: 0,
            min: 0,
            max: 100
        },

        // ==========================================
        // GST
        // ==========================================

        gstRate: {
            type: Number,
            default: 0,
            min: 0
        },

        cgstRate: {
            type: Number,
            default: 0,
            min: 0
        },

        cgstAmount: {
            type: Number,
            default: 0,
            min: 0
        },

        sgstRate: {
            type: Number,
            default: 0,
            min: 0
        },

        sgstAmount: {
            type: Number,
            default: 0,
            min: 0
        },

        igstRate: {
            type: Number,
            default: 0,
            min: 0
        },

        igstAmount: {
            type: Number,
            default: 0,
            min: 0
        },

        gst: {
            type: Number,
            default: 0,
            min: 0
        },

        // ==========================================
        // FINAL TOTAL
        // ==========================================

        total: {
            type: Number,
            required: true,
            min: 0
        },

        // ==========================================
        // PAYMENT
        // ==========================================

        paymentMethod: {
            type: String,
            enum: [
                "cash",
                "upi",
                "card",
                "credit"
            ],
            default: "cash"
        },

        amountPaid: {
            type: Number,
            required: true,
            min: 0,
            default: 0
        },

        dueAmount: {
            type: Number,
            default: 0,
            min: 0
        },

        // ==========================================
        // BILL STATUS
        // ==========================================

        status: {
            type: String,
            enum: [
                "active",
                "void"
            ],
            default: "active"
        },

        voidedAt: {
            type: Date,
            default: null
        },

        voidedBy: {
            type: mongoose.Schema.Types.ObjectId,
            default: null
        },

        voidReason: {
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

transactionSchema.index({
    shop: 1,
    invoiceNumber: 1
}, {
    unique: true
});

transactionSchema.index({
    shop: 1,
    createdAt: -1
});

transactionSchema.index({
    owner: 1,
    shop: 1,
    status: 1
});

// =====================================================
// MODEL
// =====================================================

module.exports = mongoose.model(
    "Transaction",
    transactionSchema
);
