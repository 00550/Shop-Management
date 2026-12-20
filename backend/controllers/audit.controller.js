
const mongoose = require("mongoose");
const { z } = require("zod");

const Shop = require("../models/Shop");
const AuditLog = require("../models/AuditLog");

const {
    rangeFromQuery
} = require("../utils/dates");

const {
    parsePagination,
    buildPage
} = require("../utils/paginate");

// ==========================================
// QUERY VALIDATION
// ==========================================

const auditQuerySchema = z.object({
    shopId: z.string().optional(),
    entity: z.string().trim().min(1).optional(),
    action: z.string().trim().min(1).optional(),
    from: z.string().optional(),
    to: z.string().optional(),
    page: z.string().optional(),
    limit: z.string().optional()
});

// ==========================================
// GET AUDIT LOGS
// GET /api/audit
// OWNER ONLY
// ==========================================

const getAuditLogsController = async (
    req,
    res,
    next
) => {

    try {

        // ======================================
        // VALIDATE QUERY
        // ======================================

        const result = auditQuerySchema.safeParse(
            req.query
        );

        if (!result.success) {
            const error = new Error(
                result.error.issues[0].message
            );

            error.statusCode = 400;

            throw error;
        }

        const {
            shopId,
            entity,
            action,
            from,
            to
        } = result.data;

        // ======================================
        // VERIFY SHOP ACCESS
        // ======================================

        let shopIds;

        if (shopId) {

            if (
                !mongoose.Types.ObjectId.isValid(shopId)
            ) {
                const error = new Error(
                    "Shop not found"
                );

                error.statusCode = 404;

                throw error;
            }

            const shop = await Shop.findOne({
                _id: shopId,
                owner: req.user._id
            }).select("_id");

            if (!shop) {
                const error = new Error(
                    "Shop not found"
                );

                error.statusCode = 404;

                throw error;
            }

            shopIds = [shop._id];

        } else {

            const shops = await Shop.find({
                owner: req.user._id
            }).select("_id");

            shopIds = shops.map(
                (shop) => shop._id
            );
        }

        // ======================================
        // BUILD QUERY
        // ======================================

        const query = {
            owner: req.user._id,
            shop: {
                $in: shopIds
            }
        };

        if (entity) {
            query.entity = entity;
        }

        if (action) {
            query.action = action;
        }

        
        // ======================================
        // DATE FILTER
        // ======================================

        if (from || to) {

            let range;

            try {

                range = rangeFromQuery(
                    from,
                    to
                );

            } catch (dateError) {

                dateError.statusCode = 400;
                throw dateError;
            }

            query.createdAt = {
                $gte: range.start,
                $lt: range.end
            };
        }


        // ======================================
        // PAGINATION
        // ======================================

        const {
            page,
            limit,
            skip
        } = parsePagination(req.query);

        // ======================================
        // FETCH AUDIT LOGS
        // ======================================

        const [items, total] = await Promise.all([

            AuditLog.find(query)
                .sort({
                    createdAt: -1,
                    _id: -1
                })
                .skip(skip)
                .limit(limit)
                .lean(),

            AuditLog.countDocuments(query)

        ]);

        return res.json(
            buildPage(
                items,
                total,
                page,
                limit
            )
        );

    } catch (error) {

        if (!error.statusCode) {
            error.clientMessage =
                "Failed to fetch audit logs";
        }

        return next(error);
    }
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
    getAuditLogsController
};
