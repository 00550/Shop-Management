
const { z } = require("zod");

// =====================================================
// PRODUCT VALIDATION
// =====================================================

const objectIdSchema = z
    .string({
        message: "Invalid ID"
    })
    .trim()
    .regex(
        /^[0-9a-fA-F]{24}$/,
        "Invalid ID"
    );

// =====================================================
// CREATE PRODUCT
// =====================================================

const createProductSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Product name is required"),

    category: z
        .string()
        .trim()
        .optional()
        .default(""),

    price: z.coerce
        .number()
        .finite()
        .min(0, "Invalid product price"),

    costPrice: z.coerce
        .number()
        .finite()
        .min(0, "Invalid cost price")
        .default(0),

    stock: z.coerce
        .number()
        .finite()
        .min(0, "Invalid stock quantity")
        .default(0),

    lowStockThreshold: z.coerce
        .number()
        .finite()
        .min(0, "Invalid low stock threshold")
        .default(5),

    shopId: objectIdSchema
});

// =====================================================
// UPDATE PRODUCT
// =====================================================

const updateProductSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Product name cannot be empty")
        .optional(),

    category: z
        .string()
        .trim()
        .optional(),

    price: z.coerce
        .number()
        .finite()
        .min(0, "Invalid product price")
        .optional(),

    costPrice: z.coerce
        .number()
        .finite()
        .min(0, "Invalid cost price")
        .optional(),

    stock: z.coerce
        .number()
        .finite()
        .min(0, "Invalid stock quantity")
        .optional(),

    lowStockThreshold: z.coerce
        .number()
        .finite()
        .min(0, "Invalid low stock threshold")
        .optional(),

    shopId: objectIdSchema.optional()
}).refine(
    (data) => Object.keys(data).length > 0,
    {
        message: "At least one field is required"
    }
);

module.exports = {
    createProductSchema,
    updateProductSchema
};
