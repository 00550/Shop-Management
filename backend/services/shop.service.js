const Shop = require("../models/Shop");


// =====================================================
// SERVICE ERROR
// =====================================================

class ServiceError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
    }
}


// =====================================================
// CREATE SHOP
// =====================================================

const createShop = async ({
    userId,
    data
}) => {

    const {
        shopName,
        shopAddress,
        phone,
        email,
        gstNumber,

        accountName,
        accountNumber,
        bankName,
        ifscCode,

        upiId
    } = data;


    // =================================================
    // VALIDATION
    // =================================================

    if (!shopName || !shopAddress) {
        throw new ServiceError(
            "Shop name and address are required",
            400
        );
    }


    // =================================================
    // CREATE SHOP
    // =================================================

    const shop = await Shop.create({

        owner: userId,

        shopName:
            shopName.trim(),

        shopAddress:
            shopAddress.trim(),

        phone:
            phone
                ? phone.trim()
                : "",

        email:
            email
                ? email.trim()
                : "",

        gstNumber:
            gstNumber
                ? gstNumber.trim()
                : "",

        accountName:
            accountName
                ? accountName.trim()
                : "",

        accountNumber:
            accountNumber
                ? accountNumber.trim()
                : "",

        bankName:
            bankName
                ? bankName.trim()
                : "",

        ifscCode:
            ifscCode
                ? ifscCode.trim().toUpperCase()
                : "",

        upiId:
            upiId
                ? upiId.trim()
                : ""
    });


    return shop;
};


// =====================================================
// GET ALL SHOPS
// =====================================================

const getAllShops = async ({
    userId
}) => {

    const shops = await Shop.find({
        owner: userId
    }).sort({
        createdAt: -1
    });

    return shops;
};


// =====================================================
// GET SINGLE SHOP
// =====================================================

const getShopById = async ({
    userId,
    shopId,
    allowedShopId = null
}) => {

    if (
        allowedShopId &&
        String(allowedShopId) !== String(shopId)
    ) {
        throw new ServiceError(
            "Shop not found",
            404
        );
    }

    const shop = await Shop.findOne({
        _id: shopId,
        owner: userId
    });


    if (!shop) {
        throw new ServiceError(
            "Shop not found",
            404
        );
    }


    return shop;
};


// =====================================================
// UPDATE SHOP
// =====================================================

const updateShop = async ({
    userId,
    shopId,
    data
}) => {

    const {
        shopName,
        shopAddress,
        phone,
        email,
        gstNumber,

        accountName,
        accountNumber,
        bankName,
        ifscCode,

        upiId,

        status
    } = data;


    // =================================================
    // FIND SHOP
    // =================================================

    const shop = await Shop.findOne({
        _id: shopId,
        owner: userId
    });


    if (!shop) {
        throw new ServiceError(
            "Shop not found",
            404
        );
    }


    // =================================================
    // UPDATE SHOP INFORMATION
    // =================================================

    if (shopName !== undefined) {
        shop.shopName = shopName;
    }

    if (shopAddress !== undefined) {
        shop.shopAddress = shopAddress;
    }

    if (phone !== undefined) {
        shop.phone = phone;
    }

    if (email !== undefined) {
        shop.email = email;
    }

    if (gstNumber !== undefined) {
        shop.gstNumber = gstNumber;
    }


    // =================================================
    // UPDATE BANK DETAILS
    // =================================================

    if (accountName !== undefined) {
        shop.accountName = accountName;
    }

    if (accountNumber !== undefined) {
        shop.accountNumber = accountNumber;
    }

    if (bankName !== undefined) {
        shop.bankName = bankName;
    }

    if (ifscCode !== undefined) {
        shop.ifscCode = ifscCode;
    }


    // =================================================
    // UPDATE UPI
    // =================================================

    if (upiId !== undefined) {
        shop.upiId = upiId;
    }


    // =================================================
    // UPDATE STATUS
    // =================================================

    if (status !== undefined) {
        shop.status = status;
    }


    // =================================================
    // VALIDATE REQUIRED FIELDS
    // =================================================

    if (
        !shop.shopName ||
        !shop.shopAddress
    ) {
        throw new ServiceError(
            "Shop name and address are required",
            400
        );
    }


    // =================================================
    // SAVE
    // =================================================

    await shop.save();


    return shop;
};


// =====================================================
// DELETE SHOP
// =====================================================

const deleteShop = async ({
    userId,
    shopId
}) => {

    const shop = await Shop.findOne({
        _id: shopId,
        owner: userId
    });


    if (!shop) {
        throw new ServiceError(
            "Shop not found",
            404
        );
    }


    await Shop.findByIdAndDelete(
        shopId
    );
};


// =====================================================
// EXPORTS
// =====================================================

module.exports = {
    createShop,
    getAllShops,
    getShopById,
    updateShop,
    deleteShop
};