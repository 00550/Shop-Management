
const mongoose = require("mongoose");

const Shop = require("../models/Shop");

const shopScope = async (req, res, next) => {

    try {

        const requestedShopId =
            req.query.shopId || req.body?.shopId;

        // ==========================================
        // STAFF SCOPE
        // ==========================================

        if (req.user.role === "staff") {

            req.scope = {
                ownerId: req.user.ownerId,
                shopId: req.user.shopId,
                role: "staff",
                actorId: req.user._id,
                actorName: req.user.name
            };

            return next();
        }

        // ==========================================
        // OWNER SCOPE
        // ==========================================

        if (!requestedShopId) {
            return res.status(400).json({
                message: "Shop ID is required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(requestedShopId)) {
            return res.status(404).json({
                message: "Shop not found"
            });
        }

        const shop = await Shop.findOne({
            _id: requestedShopId,
            owner: req.user._id
        }).select("_id");

        if (!shop) {
            return res.status(404).json({
                message: "Shop not found"
            });
        }

        req.scope = {
            ownerId: req.user._id,
            shopId: shop._id,
            role: "owner",
            actorId: req.user._id,
            actorName: req.user.name
        };

        return next();

    } catch (error) {

        return next(error);
    }
};

module.exports = shopScope;
