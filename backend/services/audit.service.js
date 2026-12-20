
const AuditLog = require("../models/AuditLog");

// ==========================================
// LOG AUDIT
// ==========================================

const logAudit = async (
    {
        scope,
        action,
        entity,
        entityId = null,
        summary = "",
        meta = {}
    },
    session = null
) => {

    try {

        if (!scope) {
            throw new Error("Audit scope is required");
        }

        const auditData = {
            owner: scope.ownerId,
            shop: scope.shopId,
            actor: scope.actorId,
            actorRole: scope.role,
            actorName: scope.actorName,
            action,
            entity,
            entityId,
            summary,
            meta
        };

        // ======================================
        // WITH TRANSACTION SESSION
        // ======================================

        if (session) {

            const [auditLog] = await AuditLog.create(
                [auditData],
                {
                    session
                }
            );

            return auditLog;
        }

        // ======================================
        // WITHOUT SESSION
        // ======================================

        const [auditLog] = await AuditLog.create([
            auditData
        ]);

        return auditLog;

    } catch (error) {

        // When a session is provided, audit
        // failure must propagate to the caller.
        if (session) {
            throw error;
        }

        // Without a session, audit failure
        // must never break the main operation.
        console.error(
            "Audit logging failed:",
            error.message
        );

        return null;
    }
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
    logAudit
};
