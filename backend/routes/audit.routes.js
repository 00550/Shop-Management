
const express = require("express");

const {
    protect,
    ownerOnly
} = require("../middleware/authMiddleware");

const {
    getAuditLogsController
} = require("../controllers/audit.controller");

const router = express.Router();

// ==========================================
// GET AUDIT LOGS
// GET /api/audit
// OWNER ONLY
// ==========================================

router.get(
    "/",
    protect,
    ownerOnly,
    getAuditLogsController
);

module.exports = router;
