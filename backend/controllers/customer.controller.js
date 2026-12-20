
const {
    createCustomer,
    getCustomers,
    getCustomerById,
    updateCustomer,
    deleteCustomer
} = require("../services/customer.service");

// =====================================================
// CREATE CUSTOMER
// =====================================================

const createCustomerController = async (
    req,
    res,
    next
) => {
    try {
        const customer = await createCustomer({
            userId: req.user._id,
            auth: req.user,
            data: req.body
        });

        return res.status(201).json({
            message: "Customer added successfully",
            customer
        });
    } catch (error) {
        if (!error.statusCode) {
            error.clientMessage = "Failed to add customer";
        }

        return next(error);
    }
};

// =====================================================
// GET CUSTOMERS
// =====================================================

const getCustomersController = async (
    req,
    res,
    next
) => {
    try {
        const customers = await getCustomers({
            userId: req.user._id,
            auth: req.user,
            shopId: req.query.shopId
        });

        return res.json({
            count: customers.length,
            customers
        });
    } catch (error) {
        if (!error.statusCode) {
            error.clientMessage = "Failed to fetch customers";
        }

        return next(error);
    }
};

// =====================================================
// GET SINGLE CUSTOMER
// =====================================================

const getCustomerByIdController = async (
    req,
    res,
    next
) => {
    try {
        const customer = await getCustomerById({
            userId: req.user._id,
            auth: req.user,
            customerId: req.params.id
        });

        return res.json({
            customer
        });
    } catch (error) {
        if (!error.statusCode) {
            error.clientMessage = "Failed to fetch customer";
        }

        return next(error);
    }
};

// =====================================================
// UPDATE CUSTOMER
// OWNER ONLY
// =====================================================

const updateCustomerController = async (
    req,
    res,
    next
) => {
    try {
        const customer = await updateCustomer({
            userId: req.user._id,
            customerId: req.params.id,
            data: req.body
        });

        return res.json({
            message: "Customer updated successfully",
            customer
        });
    } catch (error) {
        if (!error.statusCode) {
            error.clientMessage = "Failed to update customer";
        }

        return next(error);
    }
};

// =====================================================
// DELETE CUSTOMER
// OWNER ONLY
// =====================================================

const deleteCustomerController = async (
    req,
    res,
    next
) => {
    try {
        await deleteCustomer({
            userId: req.user._id,
            customerId: req.params.id
        });

        return res.json({
            message: "Customer deleted successfully"
        });
    } catch (error) {
        if (!error.statusCode) {
            error.clientMessage = "Failed to delete customer";
        }

        return next(error);
    }
};

module.exports = {
    createCustomerController,
    getCustomersController,
    getCustomerByIdController,
    updateCustomerController,
    deleteCustomerController
};
