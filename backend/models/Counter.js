
const mongoose = require("mongoose");

// =====================================================
// COUNTER SCHEMA
// Used for sequential invoice numbering per shop/year
// =====================================================

const counterSchema = new mongoose.Schema(
    {
        _id: {
            type: String,
            required: true
        },

        seq: {
            type: Number,
            default: 0,
            min: 0
        }
    },
    {
        versionKey: false
    }
);

module.exports = mongoose.model(
    "Counter",
    counterSchema
);
