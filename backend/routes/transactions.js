
const express = require("express");

const {
    protect,
    requireRole,
    ownerOnly
} = require("../middleware/authMiddleware");

const validate = require("../middleware/validate");

const {
    transactionSchema,
    voidTransactionSchema
} = require("../validators/transaction.validator");

const {
    createTransactionController,
    getTransactionsController,
    voidTransactionController,
    exportTransactionsController
} = require("../controllers/transactionController");

const router = express.Router();

// =====================================================
// EXPORT SALES REGISTER CSV
// GET /api/transactions/export.csv
// OWNER ONLY
// =====================================================

router.get(
    "/export.csv",
    protect,
    ownerOnly,
    exportTransactionsController
);

// =====================================================
// CREATE NEW BILL
// POST /api/transactions
// OWNER + STAFF
// =====================================================

router.post(
    "/",
    protect,
    requireRole("owner", "staff"),
    validate(transactionSchema),
    createTransactionController
);

// =====================================================
// GET SHOP TRANSACTIONS
// GET /api/transactions
// OWNER + STAFF
// =====================================================

router.get(
    "/",
    protect,
    requireRole("owner", "staff"),
    getTransactionsController
);

// =====================================================
// VOID TRANSACTION
// POST /api/transactions/:id/void
// OWNER ONLY
// =====================================================

router.post(
    "/:id/void",
    protect,
    ownerOnly,
    validate(voidTransactionSchema),
    voidTransactionController
);

module.exports = router;
