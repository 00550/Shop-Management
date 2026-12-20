
const { z } = require("zod");

const objectIdSchema = z
    .string()
    .trim()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID");

// Validate datetime-local format and actual calendar date.
// The service interprets this value as Indian Standard Time (IST).
const billDateSchema = z
    .string()
    .trim()
    .regex(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,
        "Valid bill date and time is required"
    )
    .refine((value) => {
        const [datePart, timePart] = value.split("T");

        const [year, month, day] = datePart.split("-").map(Number);
        const [hour, minute] = timePart.split(":").map(Number);

        const date = new Date(Date.UTC(year, month - 1, day));

        return (
            date.getUTCFullYear() === year &&
            date.getUTCMonth() === month - 1 &&
            date.getUTCDate() === day &&
            hour >= 0 &&
            hour <= 23 &&
            minute >= 0 &&
            minute <= 59
        );
    }, "Invalid bill date and time");

const transactionSchema = z.object({
    shopId: objectIdSchema.optional(),

    billDate: billDateSchema,

    customerName: z.string().trim().optional(),

    customerPhone: z.string().trim().optional(),

    customerId: objectIdSchema.optional(),

    items: z
        .array(
            z.object({
                productId: objectIdSchema,

                quantity: z.coerce
                    .number()
                    .int()
                    .positive("Quantity must be a positive whole number")
            })
        )
        .min(1, "At least one product is required"),

    discount: z.coerce
        .number()
        .min(0)
        .max(100)
        .default(0),

    gstRate: z.coerce
        .number()
        .min(0)
        .default(0),

    taxType: z
        .enum(["intra", "inter"])
        .default("intra"),

    paymentMethod: z
        .enum(["cash", "upi", "card", "credit"])
        .default("cash"),

    amountPaid: z.coerce
        .number()
        .finite()
        .min(0, "Amount paid cannot be negative")
        .optional()
});

const voidTransactionSchema = z.object({
    reason: z
        .string()
        .trim()
        .min(1, "Void reason is required")
        .max(500, "Void reason cannot exceed 500 characters")
});

module.exports = {
    transactionSchema,
    voidTransactionSchema
};
