
const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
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

        actor: {
            type: mongoose.Schema.Types.ObjectId,
            required: true
        },

        actorRole: {
            type: String,
            enum: ["owner", "staff"],
            required: true
        },

        actorName: {
            type: String,
            required: true,
            trim: true
        },

        action: {
            type: String,
            required: true,
            trim: true
        },

        entity: {
            type: String,
            required: true,
            trim: true
        },

        entityId: {
            type: mongoose.Schema.Types.ObjectId,
            default: null
        },

        summary: {
            type: String,
            default: "",
            trim: true
        },

        meta: {
            type: mongoose.Schema.Types.Mixed,
            default: {}
        },

        createdAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        versionKey: false
    }
);

// ==========================================
// INDEXES
// ==========================================

auditLogSchema.index({
    shop: 1,
    createdAt: -1
});

module.exports = mongoose.model(
    "AuditLog",
    auditLogSchema
);
