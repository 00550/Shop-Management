
const Product = require("../models/Product");
const Shop = require("../models/Shop");

class ServiceError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
    }
}

// =====================================================
// CREATE PRODUCT
// OWNER ONLY
// =====================================================

const createProduct = async ({ userId, data }) => {
    const {
        name,
        category,
        price,
        costPrice = 0,
        stock = 0,
        lowStockThreshold = 5,
        shopId
    } = data;

    if (!name || !shopId) {
        throw new ServiceError(
            "Product name and shop ID are required",
            400
        );
    }

    const productPrice = Number(price);
    const productCostPrice = Number(costPrice);
    const productStock = Number(stock);
    const threshold = Number(lowStockThreshold);

    if (
        !Number.isFinite(productPrice) ||
        productPrice < 0
    ) {
        throw new ServiceError(
            "Invalid product price",
            400
        );
    }

    if (
        !Number.isFinite(productCostPrice) ||
        productCostPrice < 0
    ) {
        throw new ServiceError(
            "Invalid cost price",
            400
        );
    }

    if (
        !Number.isFinite(productStock) ||
        productStock < 0
    ) {
        throw new ServiceError(
            "Invalid stock quantity",
            400
        );
    }

    if (
        !Number.isFinite(threshold) ||
        threshold < 0
    ) {
        throw new ServiceError(
            "Invalid low stock threshold",
            400
        );
    }

    const shop = await Shop.findOne({
        _id: shopId,
        owner: userId
    });

    if (!shop) {
        throw new ServiceError(
            "Shop not found or access denied",
            404
        );
    }

    const existingProduct = await Product.findOne({
        name: name.trim(),
        shop: shopId,
        owner: userId
    });

    if (existingProduct) {
        throw new ServiceError(
            "Product already exists in this shop",
            400
        );
    }

    const product = await Product.create({
        name: name.trim(),
        category: category
            ? category.trim()
            : "",
        price: Number(productPrice.toFixed(2)),
        costPrice: Number(productCostPrice.toFixed(2)),
        stock: productStock,
        lowStockThreshold: threshold,
        shop: shopId,
        owner: userId
    });

    return product;
};

// =====================================================
// GET SHOP PRODUCTS
// OWNER + STAFF
// =====================================================

const getShopProducts = async ({
    userId,
    auth,
    shopId: requestedShopId
}) => {
    const actorUserId =
        auth?._id || userId;

    if (!actorUserId) {
        throw new ServiceError(
            "Authenticated user is required",
            401
        );
    }

    const effectiveOwnerId =
        auth?.role === "staff"
            ? auth.ownerId
            : actorUserId;

    const effectiveShopId =
        auth?.role === "staff"
            ? auth.shopId
            : requestedShopId;

    if (!effectiveShopId) {
        throw new ServiceError(
            "Shop ID is required",
            400
        );
    }

    const shop = await Shop.findOne({
        _id: effectiveShopId,
        owner: effectiveOwnerId
    });

    if (!shop) {
        throw new ServiceError(
            "Shop not found or access denied",
            404
        );
    }

    const products = await Product.find({
        shop: effectiveShopId,
        owner: effectiveOwnerId
    })
        .select(
            "_id name category price stock costPrice lowStockThreshold shop owner createdAt updatedAt"
        )
        .sort({
            createdAt: -1
        });

    return products;
};

// =====================================================
// UPDATE PRODUCT
// OWNER ONLY
// =====================================================

const updateProduct = async ({
    userId,
    productId,
    data
}) => {
    const {
        name,
        category,
        price,
        costPrice,
        stock,
        lowStockThreshold,
        shopId
    } = data;

    const product = await Product.findOne({
        _id: productId,
        owner: userId
    });

    if (!product) {
        throw new ServiceError(
            "Product not found",
            404
        );
    }

    // ==========================================
    // CHANGE SHOP
    // ==========================================

    if (shopId) {
        const shop = await Shop.findOne({
            _id: shopId,
            owner: userId
        });

        if (!shop) {
            throw new ServiceError(
                "Shop not found or access denied",
                404
            );
        }

        product.shop = shopId;
    }

    // ==========================================
    // UPDATE NAME
    // ==========================================

    if (name !== undefined) {
        if (!name.trim()) {
            throw new ServiceError(
                "Product name cannot be empty",
                400
            );
        }

        product.name = name.trim();
    }

    // ==========================================
    // UPDATE CATEGORY
    // ==========================================

    if (category !== undefined) {
        product.category = category.trim();
    }

    // ==========================================
    // UPDATE SELLING PRICE
    // ==========================================

    if (price !== undefined) {
        const productPrice = Number(price);

        if (
            !Number.isFinite(productPrice) ||
            productPrice < 0
        ) {
            throw new ServiceError(
                "Invalid product price",
                400
            );
        }

        product.price = Number(
            productPrice.toFixed(2)
        );
    }

    // ==========================================
    // UPDATE COST PRICE
    // ==========================================

    if (costPrice !== undefined) {
        const productCostPrice = Number(costPrice);

        if (
            !Number.isFinite(productCostPrice) ||
            productCostPrice < 0
        ) {
            throw new ServiceError(
                "Invalid cost price",
                400
            );
        }

        product.costPrice = Number(
            productCostPrice.toFixed(2)
        );
    }

    // ==========================================
    // UPDATE STOCK
    // ==========================================

    if (stock !== undefined) {
        const productStock = Number(stock);

        if (
            !Number.isFinite(productStock) ||
            productStock < 0
        ) {
            throw new ServiceError(
                "Invalid stock quantity",
                400
            );
        }

        product.stock = productStock;
    }

    // ==========================================
    // UPDATE LOW STOCK THRESHOLD
    // ==========================================

    if (lowStockThreshold !== undefined) {
        const threshold = Number(lowStockThreshold);

        if (
            !Number.isFinite(threshold) ||
            threshold < 0
        ) {
            throw new ServiceError(
                "Invalid low stock threshold",
                400
            );
        }

        product.lowStockThreshold = threshold;
    }

    await product.save();

    return product;
};

// =====================================================
// DELETE PRODUCT
// OWNER ONLY
// =====================================================

const deleteProduct = async ({
    userId,
    productId
}) => {
    const product = await Product.findOne({
        _id: productId,
        owner: userId
    });

    if (!product) {
        throw new ServiceError(
            "Product not found",
            404
        );
    }

    await Product.findByIdAndDelete(productId);
};

// =====================================================
// EXPORTS
// =====================================================

module.exports = {
    createProduct,
    getShopProducts,
    updateProduct,
    deleteProduct
};
