const {
    createShop,
    getAllShops,
    getShopById,
    updateShop,
    deleteShop
} = require("../services/shop.service");


// =====================================================
// CREATE SHOP
// POST /api/shop
// =====================================================

const createShopController = async (
    req,
    res,
    next
) => {

    try {

        const shop = await createShop({
            userId: req.user._id,
            data: req.body
        });


        return res.status(201).json({
            message: "Shop created successfully",
            shop
        });

    } catch (error) {

        if (!error.statusCode) {
            error.clientMessage =
                "Failed to create shop";
        }

        return next(error);
    }
};


// =====================================================
// GET ALL SHOPS
// GET /api/shop
// =====================================================

const getAllShopsController = async (
    req,
    res,
    next
) => {

    try {

        const shops = await getAllShops({
            userId: req.user._id
        });


        return res.json({
            count: shops.length,
            shops
        });

    } catch (error) {

        if (!error.statusCode) {
            error.clientMessage =
                "Failed to fetch shops";
        }

        return next(error);
    }
};


// =====================================================
// GET SINGLE SHOP
// GET /api/shop/:id
// =====================================================

const getShopByIdController = async (
    req,
    res,
    next
) => {

    try {

        const isStaff = req.user.role === "staff";

        const shop = await getShopById({
            userId: isStaff ? req.user.ownerId : req.user._id,
            shopId: req.params.id,
            // Staff may only read their own assigned shop
            allowedShopId: isStaff ? req.user.shopId : null
        });


        return res.json({
            shop
        });

    } catch (error) {

        if (!error.statusCode) {
            error.clientMessage =
                "Failed to fetch shop";
        }

        return next(error);
    }
};


// =====================================================
// UPDATE SHOP
// PUT /api/shop/:id
// =====================================================

const updateShopController = async (
    req,
    res,
    next
) => {

    try {

        const shop = await updateShop({
            userId: req.user._id,
            shopId: req.params.id,
            data: req.body
        });


        return res.json({
            message: "Shop updated successfully",
            shop
        });

    } catch (error) {

        if (!error.statusCode) {
            error.clientMessage =
                "Failed to update shop";
        }

        return next(error);
    }
};


// =====================================================
// DELETE SHOP
// DELETE /api/shop/:id
// =====================================================

const deleteShopController = async (
    req,
    res,
    next
) => {

    try {

        await deleteShop({
            userId: req.user._id,
            shopId: req.params.id
        });


        return res.json({
            message: "Shop deleted successfully"
        });

    } catch (error) {

        if (!error.statusCode) {
            error.clientMessage =
                "Failed to delete shop";
        }

        return next(error);
    }
};


// =====================================================
// EXPORTS
// =====================================================

module.exports = {
    createShopController,
    getAllShopsController,
    getShopByIdController,
    updateShopController,
    deleteShopController
};