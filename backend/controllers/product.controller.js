
const {
    createProduct,
    getShopProducts,
    updateProduct,
    deleteProduct
} = require("../services/product.service");

// =====================================================
// CREATE PRODUCT
// =====================================================

const createProductController = async (req, res, next) => {
    try {
        const product = await createProduct({
            userId: req.user._id,
            data: req.body
        });

        return res.status(201).json({
            message: "Product added successfully",
            product
        });
    } catch (error) {
        if (!error.statusCode) {
            error.clientMessage = "Failed to create product";
        }

        return next(error);
    }
};

// =====================================================
// GET PRODUCTS
// =====================================================

const getShopProductsController = async (req, res, next) => {
    try {
        const products = await getShopProducts({
            userId: req.user._id,
            auth: req.user,
            shopId: req.query.shopId
        });

        return res.json({
            count: products.length,
            products
        });
    } catch (error) {
        if (!error.statusCode) {
            error.clientMessage = "Failed to fetch products";
        }

        return next(error);
    }
};

// =====================================================
// UPDATE PRODUCT
// =====================================================

const updateProductController = async (req, res, next) => {
    try {
        const product = await updateProduct({
            userId: req.user._id,
            productId: req.params.id,
            data: req.body
        });

        return res.json({
            message: "Product updated successfully",
            product
        });
    } catch (error) {
        if (!error.statusCode) {
            error.clientMessage = "Failed to update product";
        }

        return next(error);
    }
};

// =====================================================
// DELETE PRODUCT
// =====================================================

const deleteProductController = async (req, res, next) => {
    try {
        await deleteProduct({
            userId: req.user._id,
            productId: req.params.id
        });

        return res.json({
            message: "Product deleted successfully"
        });
    } catch (error) {
        if (!error.statusCode) {
            error.clientMessage = "Failed to delete product";
        }

        return next(error);
    }
};

module.exports = {
    createProductController,
    getShopProductsController,
    updateProductController,
    deleteProductController
};