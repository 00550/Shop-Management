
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
    exportTransactionsController,
    monthlyTransactionReportController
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
// MONTHLY TRANSACTION REPORT
// GET /api/transactions/monthly-report
// OWNER ONLY
// =====================================================

router.get(
    "/monthly-report",
    protect,
    ownerOnly,
    monthlyTransactionReportController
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
