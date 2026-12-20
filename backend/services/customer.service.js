
const Customer = require("../models/Customer");
const Shop = require("../models/Shop");

class ServiceError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
    }
}

// =====================================================
// CREATE CUSTOMER
// OWNER + STAFF
// =====================================================

const createCustomer = async ({
    userId,
    auth,
    data
}) => {
    const {
        name,
        phone,
        email,
        address
    } = data;

    // ==========================================
    // IDENTIFY ACTOR
    // ==========================================

    const actorUserId =
        auth?._id || userId;

    if (!actorUserId) {
        throw new ServiceError(
            "Authenticated user is required",
            401
        );
    }

    // ==========================================
    // EFFECTIVE OWNER
    // ==========================================

    const effectiveOwnerId =
        auth?.role === "staff"
            ? auth.ownerId
            : actorUserId;

    // ==========================================
    // EFFECTIVE SHOP
    // ==========================================
    //
    // OWNER:
    // shopId comes from request
    //
    // STAFF:
    // shopId comes from authenticated user
    //

    const requestedShopId = data.shopId;

    const effectiveShopId =
        auth?.role === "staff"
            ? auth.shopId
            : requestedShopId;

    // ==========================================
    // BASIC VALIDATION
    // ==========================================

    if (
        !name ||
        !phone ||
        !effectiveShopId
    ) {
        throw new ServiceError(
            "Name, phone and shopId are required",
            400
        );
    }

    // ==========================================
    // CHECK SHOP ACCESS
    // ==========================================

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

    // ==========================================
    // CHECK DUPLICATE CUSTOMER
    // ==========================================

    const existingCustomer =
        await Customer.findOne({
            phone: phone.trim(),
            shop: effectiveShopId,
            owner: effectiveOwnerId
        });

    if (existingCustomer) {
        throw new ServiceError(
            "Customer with this phone number already exists",
            400
        );
    }

    // ==========================================
    // CREATE CUSTOMER
    // ==========================================

    const customer =
        await Customer.create({
            name: name.trim(),
            phone: phone.trim(),
            email: email
                ? email.trim()
                : "",
            address: address
                ? address.trim()
                : "",
            shop: effectiveShopId,
            owner: effectiveOwnerId,
            totalPurchase: 0,
            totalTransactions: 0
        });

    return customer;
};

// =====================================================
// GET CUSTOMERS
// OWNER + STAFF
// =====================================================

const getCustomers = async ({
    userId,
    auth,
    shopId: requestedShopId
}) => {

    // ==========================================
    // IDENTIFY ACTOR
    // ==========================================

    const actorUserId =
        auth?._id || userId;

    if (!actorUserId) {
        throw new ServiceError(
            "Authenticated user is required",
            401
        );
    }

    // ==========================================
    // EFFECTIVE OWNER
    // ==========================================

    const effectiveOwnerId =
        auth?.role === "staff"
            ? auth.ownerId
            : actorUserId;

    // ==========================================
    // EFFECTIVE SHOP
    // ==========================================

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

    // ==========================================
    // CHECK SHOP ACCESS
    // ==========================================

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

    // ==========================================
    // GET CUSTOMERS
    // ==========================================

    const customers =
        await Customer.find({
            shop: effectiveShopId,
            owner: effectiveOwnerId
        }).sort({
            createdAt: -1
        });

    return customers;
};

// =====================================================
// GET SINGLE CUSTOMER
// OWNER + STAFF
// =====================================================

const getCustomerById = async ({
    userId,
    auth,
    customerId
}) => {

    // ==========================================
    // IDENTIFY ACTOR
    // ==========================================

    const actorUserId =
        auth?._id || userId;

    if (!actorUserId) {
        throw new ServiceError(
            "Authenticated user is required",
            401
        );
    }

    // ==========================================
    // STAFF ACCESS
    // ==========================================

    if (auth?.role === "staff") {

        const customer =
            await Customer.findOne({
                _id: customerId,
                owner: auth.ownerId,
                shop: auth.shopId
            });

        if (!customer) {
            throw new ServiceError(
                "Customer not found",
                404
            );
        }

        return customer;
    }

    // ==========================================
    // OWNER ACCESS
    // ==========================================

    const customer =
        await Customer.findOne({
            _id: customerId,
            owner: actorUserId
        });

    if (!customer) {
        throw new ServiceError(
            "Customer not found",
            404
        );
    }

    return customer;
};

// =====================================================
// UPDATE CUSTOMER
// OWNER ONLY
// =====================================================

const updateCustomer = async ({
    userId,
    customerId,
    data
}) => {
    const {
        name,
        phone,
        email,
        address
    } = data;

    const customer =
        await Customer.findOne({
            _id: customerId,
            owner: userId
        });

    if (!customer) {
        throw new ServiceError(
            "Customer not found",
            404
        );
    }

    // ==========================================
    // UPDATE NAME
    // ==========================================

    if (name !== undefined) {
        if (!name.trim()) {
            throw new ServiceError(
                "Customer name cannot be empty",
                400
            );
        }

        customer.name =
            name.trim();
    }

    // ==========================================
    // UPDATE PHONE
    // ==========================================

    if (phone !== undefined) {
        if (!phone.trim()) {
            throw new ServiceError(
                "Customer phone cannot be empty",
                400
            );
        }

        const existingCustomer =
            await Customer.findOne({
                phone: phone.trim(),
                shop: customer.shop,
                owner: userId,
                _id: {
                    $ne: customer._id
                }
            });

        if (existingCustomer) {
            throw new ServiceError(
                "Another customer with this phone number already exists",
                400
            );
        }

        customer.phone =
            phone.trim();
    }

    // ==========================================
    // UPDATE EMAIL
    // ==========================================

    if (email !== undefined) {
        customer.email =
            email.trim();
    }

    // ==========================================
    // UPDATE ADDRESS
    // ==========================================

    if (address !== undefined) {
        customer.address =
            address.trim();
    }

    await customer.save();

    return customer;
};

// =====================================================
// DELETE CUSTOMER
// OWNER ONLY
// =====================================================

const deleteCustomer = async ({
    userId,
    customerId
}) => {

    const customer =
        await Customer.findOne({
            _id: customerId,
            owner: userId
        });

    if (!customer) {
        throw new ServiceError(
            "Customer not found",
            404
        );
    }

    await Customer.findByIdAndDelete(
        customerId
    );
};

module.exports = {
    createCustomer,
    getCustomers,
    getCustomerById,
    updateCustomer,
    deleteCustomer
};
