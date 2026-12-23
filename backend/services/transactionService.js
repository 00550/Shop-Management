
const mongoose = require("mongoose");

const Transaction = require("../models/Transaction");
const Shop = require("../models/Shop");
const Product = require("../models/Product");
const Customer = require("../models/Customer");
const Counter = require("../models/Counter");
const StockMovement = require("../models/StockMovement");

const { logAudit } = require("./audit.service");

const {
    rangeFromQuery
} = require("../utils/dates");

const {
    parsePagination,
    buildPage
} = require("../utils/paginate");

class ServiceError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
    }
}

// =====================================================
// HELPERS
// =====================================================

const roundMoney = (value) => {
    return Number(Number(value).toFixed(2));
};

const escapeRegex = (value) => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const isValidObjectId = (value) => {
    return mongoose.Types.ObjectId.isValid(value);
};

const getEffectiveUser = ({
    authenticatedUserId,
    auth,
    requestedShopId
}) => {
    const actorUserId = auth?._id || auth?.userId || authenticatedUserId;

    if (!actorUserId) {
        throw new ServiceError(
            "Authenticated user is required",
            401
        );
    }

    const ownerId =
        auth?.role === "staff"
            ? auth.ownerId
            : actorUserId;

    const shopId =
        auth?.role === "staff"
            ? auth.shopId
            : requestedShopId;

    if (!shopId) {
        throw new ServiceError(
            "Shop ID is required",
            400
        );
    }

    if (!isValidObjectId(ownerId) || !isValidObjectId(shopId)) {
        throw new ServiceError(
            "Invalid owner or shop ID",
            400
        );
    }

    return {
        actorUserId,
        ownerId,
        shopId
    };
};

const verifyShop = async ({
    shopId,
    ownerId,
    session = null
}) => {
    let query = Shop.findOne({
        _id: shopId,
        owner: ownerId
    });

    if (session) {
        query = query.session(session);
    }

    const shop = await query;

    if (!shop) {
        throw new ServiceError(
            "Shop not found or access denied",
            404
        );
    }

    return shop;
};

const makeAuditScope = ({
    ownerId,
    shopId,
    actorId,
    auth
}) => ({
    ownerId,
    shopId,
    actorId,
    role: auth?.role || "owner",
    actorName: auth?.name || "Owner"
});

const applyTransactionFilters = ({
    filter,
    query
}) => {
    if (query.customerId) {
        if (!isValidObjectId(query.customerId)) {
            throw new ServiceError(
                "Invalid customer ID",
                400
            );
        }

        filter.customer = query.customerId;
    }

    if (query.createdBy) {
        if (!isValidObjectId(query.createdBy)) {
            throw new ServiceError(
                "Invalid createdBy ID",
                400
            );
        }

        filter.createdBy = query.createdBy;
    }

    if (query.paymentMethod) {
        const allowed = [
            "cash",
            "upi",
            "card",
            "credit"
        ];

        if (!allowed.includes(query.paymentMethod)) {
            throw new ServiceError(
                "Invalid payment method",
                400
            );
        }

        filter.paymentMethod = query.paymentMethod;
    }

    if (query.status) {
        if (!["active", "void"].includes(query.status)) {
            throw new ServiceError(
                "Invalid transaction status",
                400
            );
        }

        filter.status = query.status;
    }

    // Date filters apply to the actual bill date.
    // rangeFromQuery returns IST day boundaries.

    if (query.from || query.to) {
        try {
            const dateRange = rangeFromQuery(
                query.from,
                query.to
            );

            filter.billDate = {
                $gte: dateRange.start,
                $lt: dateRange.end
            };
        } catch (error) {
            throw new ServiceError(
                error.message,
                400
            );
        }
    }

    if (query.q) {
        const search = escapeRegex(
            String(query.q).trim()
        );

        if (search) {
            filter.$or = [
                {
                    invoiceNumber: {
                        $regex: search,
                        $options: "i"
                    }
                },
                {
                    customerName: {
                        $regex: search,
                        $options: "i"
                    }
                },
                {
                    customerPhone: {
                        $regex: search,
                        $options: "i"
                    }
                }
            ];
        }
    }

    return filter;
};

// =====================================================
// CREATE NEW BILL
// =====================================================

const createTransaction = async ({
    userId: authenticatedUserId,
    auth,
    payload
}) => {
    const {
        billDate: billDateInput,
        customerName,
        customerPhone,
        customerId,
        items,
        discount = 0,
        gstRate = 0,
        taxType = "intra",
        paymentMethod = "cash",
        amountPaid
    } = payload;

    // ==========================================
    // VALIDATE BILL DATE
    // ==========================================

    if (
        typeof billDateInput !== "string" ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(billDateInput)
    ) {
        throw new ServiceError(
            "Valid bill date and time is required",
            400
        );
    }

    const [datePart, timePart] = billDateInput.split("T");

    const [yearPart, monthPart, dayPart] =
        datePart.split("-").map(Number);

    const [hourPart, minutePart] =
        timePart.split(":").map(Number);

    const calendarCheck = new Date(
        Date.UTC(
            yearPart,
            monthPart - 1,
            dayPart
        )
    );

    const isValidDate =
        calendarCheck.getUTCFullYear() === yearPart &&
        calendarCheck.getUTCMonth() === monthPart - 1 &&
        calendarCheck.getUTCDate() === dayPart &&
        hourPart >= 0 &&
        hourPart <= 23 &&
        minutePart >= 0 &&
        minutePart <= 59;

    if (!isValidDate) {
        throw new ServiceError(
            "Invalid bill date and time",
            400
        );
    }

    // Input is interpreted as Indian Standard Time.
    const billDate = new Date(
        `${billDateInput}:00+05:30`
    );

    if (!Number.isFinite(billDate.getTime())) {
        throw new ServiceError(
            "Invalid bill date and time",
            400
        );
    }

    const {
        actorUserId,
        ownerId,
        shopId
    } = getEffectiveUser({
        authenticatedUserId,
        auth,
        requestedShopId: payload.shopId
    });

    const createdBy = actorUserId;

    // ==========================================
    // VALIDATE ITEMS
    // ==========================================

    if (!Array.isArray(items) || items.length === 0) {
        throw new ServiceError(
            "At least one product is required",
            400
        );
    }

    const discountPercent = Number(discount);

    if (
        !Number.isFinite(discountPercent) ||
        discountPercent < 0 ||
        discountPercent > 100
    ) {
        throw new ServiceError(
            "Discount must be between 0% and 100%",
            400
        );
    }

    const taxRate = Number(gstRate);

    if (!Number.isFinite(taxRate) || taxRate < 0) {
        throw new ServiceError(
            "Invalid GST rate",
            400
        );
    }

    const allowedPaymentMethods = [
        "cash",
        "upi",
        "card",
        "credit"
    ];

    if (!allowedPaymentMethods.includes(paymentMethod)) {
        throw new ServiceError(
            "Invalid payment method",
            400
        );
    }

    if (taxType !== "intra" && taxType !== "inter") {
        throw new ServiceError(
            "Invalid tax type",
            400
        );
    }

    const normalizedItems = [];

    for (const item of items) {
        if (!item.productId) {
            throw new ServiceError(
                "Product ID is required for every item",
                400
            );
        }

        if (!isValidObjectId(item.productId)) {
            throw new ServiceError(
                "Invalid product ID",
                400
            );
        }

        const quantity = Number(item.quantity);

        if (
            !Number.isFinite(quantity) ||
            !Number.isInteger(quantity) ||
            quantity < 1
        ) {
            throw new ServiceError(
                "Quantity must be a positive whole number",
                400
            );
        }

        normalizedItems.push({
            productId: item.productId,
            quantity
        });
    }

    const productIds = normalizedItems.map(
        (item) => item.productId
    );

    const uniqueProductIds = new Set(
        productIds.map((id) => id.toString())
    );

    if (uniqueProductIds.size !== productIds.length) {
        throw new ServiceError(
            "The same product cannot be added twice to one bill",
            400
        );
    }

    // ==========================================
    // START DATABASE TRANSACTION
    // ==========================================

    const session = await mongoose.startSession();

    let createdTransaction = null;

    try {
        await session.withTransaction(async () => {
            await verifyShop({
                shopId,
                ownerId,
                session
            });

            const products = await Product.find({
                _id: {
                    $in: productIds
                },
                shop: shopId,
                owner: ownerId
            }).session(session);

            if (products.length !== uniqueProductIds.size) {
                throw new ServiceError(
                    "One or more products were not found or do not belong to this shop",
                    400
                );
            }

            const productMap = new Map();

            products.forEach((product) => {
                productMap.set(
                    product._id.toString(),
                    product
                );
            });

            // ======================================
            // BUILD BILL ITEMS
            // ======================================

            const billItems = normalizedItems.map((item) => {
                const product = productMap.get(
                    item.productId.toString()
                );

                const price = Number(product.price);
                const costPrice = Number(product.costPrice || 0);

                return {
                    product: product._id,
                    productName: product.name,
                    quantity: item.quantity,
                    price,
                    costPrice,
                    total: roundMoney(
                        item.quantity * price
                    )
                };
            });

            // ======================================
            // CALCULATE BILL
            // ======================================

            const calculatedSubtotal = roundMoney(
                billItems.reduce(
                    (sum, item) => sum + item.total,
                    0
                )
            );

            const discountAmount = roundMoney(
                calculatedSubtotal *
                (discountPercent / 100)
            );

            const taxableAmount = Math.max(
                roundMoney(
                    calculatedSubtotal - discountAmount
                ),
                0
            );

            let cgstRate = 0;
            let sgstRate = 0;
            let igstRate = 0;

            let cgstAmount = 0;
            let sgstAmount = 0;
            let igstAmount = 0;

            if (taxType === "intra") {
                cgstRate = taxRate / 2;
                sgstRate = taxRate / 2;

                cgstAmount = roundMoney(
                    taxableAmount * (cgstRate / 100)
                );

                sgstAmount = roundMoney(
                    taxableAmount * (sgstRate / 100)
                );
            }

            if (taxType === "inter") {
                igstRate = taxRate;

                igstAmount = roundMoney(
                    taxableAmount * (igstRate / 100)
                );
            }

            const totalGst = roundMoney(
                cgstAmount +
                sgstAmount +
                igstAmount
            );

            const finalTotal = roundMoney(
                taxableAmount + totalGst
            );

            // ======================================
            // FIND CUSTOMER
            // ======================================

            let customer = null;

            if (customerId) {
                if (!isValidObjectId(customerId)) {
                    throw new ServiceError(
                        "Invalid customer ID",
                        400
                    );
                }

                customer = await Customer.findOne({
                    _id: customerId,
                    shop: shopId,
                    owner: ownerId
                }).session(session);

                if (!customer) {
                    throw new ServiceError(
                        "Customer not found or access denied",
                        404
                    );
                }
            } else if (
                typeof customerPhone === "string" &&
                customerPhone.trim()
            ) {
                customer = await Customer.findOne({
                    phone: customerPhone.trim(),
                    shop: shopId,
                    owner: ownerId
                }).session(session);
            }

            // ======================================
            // CREDIT VALIDATION
            // ======================================

            if (paymentMethod === "credit" && !customer) {
                throw new ServiceError(
                    "Credit bills need a saved customer",
                    400
                );
            }

            let paidAmount = finalTotal;

            if (paymentMethod === "credit") {
                paidAmount =
                    amountPaid === undefined
                        ? 0
                        : Number(amountPaid);

                if (
                    !Number.isFinite(paidAmount) ||
                    paidAmount < 0 ||
                    paidAmount > finalTotal
                ) {
                    throw new ServiceError(
                        "Invalid amount paid",
                        400
                    );
                }

                paidAmount = roundMoney(paidAmount);
            }

            const dueAmount = roundMoney(
                finalTotal - paidAmount
            );

            // ======================================
            // CUSTOMER SNAPSHOT
            // ======================================

            const finalCustomerName = customer
                ? customer.name
                : (
                    customerName &&
                    customerName.trim()
                        ? customerName.trim()
                        : "Walk-in Customer"
                );

            const finalCustomerPhone = customer
                ? customer.phone
                : (
                    customerPhone
                        ? customerPhone.trim()
                        : ""
                );

            // ======================================
            // GENERATE INVOICE NUMBER
            // ======================================

            // Use the bill's IST calendar year.
            const year = yearPart;

            const counterId =
                `invoice:${shopId}:${year}`;

            const counter = await Counter.findOneAndUpdate(
                {
                    _id: counterId
                },
                {
                    $inc: {
                        seq: 1
                    }
                },
                {
                    upsert: true,
                    new: true,
                    session,
                    setDefaultsOnInsert: true
                }
            );

            const invoiceNumber =
                `INV-${year}-${String(counter.seq).padStart(6, "0")}`;

            // ======================================
            // ATOMIC STOCK DEDUCTION
            // ======================================

            const stockMovementData = [];

            for (const item of normalizedItems) {
                const product = productMap.get(
                    item.productId.toString()
                );

                const updatedProduct =
                    await Product.findOneAndUpdate(
                        {
                            _id: item.productId,
                            shop: shopId,
                            owner: ownerId,
                            stock: {
                                $gte: item.quantity
                            }
                        },
                        {
                            $inc: {
                                stock: -item.quantity
                            }
                        },
                        {
                            session,
                            new: true
                        }
                    );

                if (!updatedProduct) {
                    throw new ServiceError(
                        `Insufficient stock for "${product.name}". Available stock: ${product.stock}`,
                        400
                    );
                }

                stockMovementData.push({
                    product: product._id,
                    quantity: item.quantity,
                    previousStock:
                        updatedProduct.stock + item.quantity,
                    newStock: updatedProduct.stock
                });
            }

            // ======================================
            // CREATE TRANSACTION
            // ======================================

            const transaction = new Transaction({
                owner: ownerId,
                shop: shopId,
                createdBy,

                invoiceNumber,
                billDate,

                customer: customer
                    ? customer._id
                    : null,

                customerName: finalCustomerName,
                customerPhone: finalCustomerPhone,

                items: billItems,

                subtotal: calculatedSubtotal,
                discount: roundMoney(discountPercent),

                gstRate: roundMoney(taxRate),

                cgstRate: roundMoney(cgstRate),
                cgstAmount: roundMoney(cgstAmount),

                sgstRate: roundMoney(sgstRate),
                sgstAmount: roundMoney(sgstAmount),

                igstRate: roundMoney(igstRate),
                igstAmount: roundMoney(igstAmount),

                gst: totalGst,
                total: finalTotal,

                paymentMethod,
                amountPaid: paidAmount,
                dueAmount,

                status: "active"
            });

            await transaction.save({
                session
            });

            // ======================================
            // STOCK MOVEMENTS
            // ======================================

            for (const movement of stockMovementData) {
                await StockMovement.create(
                    [{
                        owner: ownerId,
                        shop: shopId,
                        product: movement.product,
                        transaction: transaction._id,
                        type: "sale",
                        quantity: movement.quantity,
                        previousStock: movement.previousStock,
                        newStock: movement.newStock,
                        actor: createdBy,
                        actorName: auth?.name || "Owner",
                        note: `Sale ${invoiceNumber}`
                    }],
                    {
                        session
                    }
                );
            }

            
            // ======================================
            // UPDATE CUSTOMER TOTALS
            // ======================================

                        if (transaction.customer) {
                const customerUpdate = await Customer.updateOne(
                    {
                        _id: transaction.customer,
                        shop: transaction.shop,
                        owner: ownerId
                    },
                    {
                        $inc: {
                            totalPurchase: transaction.total,
                            totalTransactions: 1
                        }
                    },
                    {
                        session
                    }
                );

                if (customerUpdate.matchedCount === 0) {
                    throw new ServiceError("Customer not found", 404);
                }
            }
            


            // ======================================
            // AUDIT LOG
            // ======================================

            await logAudit(
                {
                    scope: makeAuditScope({
                        ownerId,
                        shopId,
                        actorId: createdBy,
                        auth
                    }),
                    action: "bill.create",
                    entity: "Transaction",
                    entityId: transaction._id,
                    summary: `Created invoice ${invoiceNumber}`,
                    meta: {
                        invoiceNumber,
                        billDate,
                        total: finalTotal,
                        amountPaid: paidAmount,
                        dueAmount,
                        paymentMethod
                    }
                },
                session
            );

            createdTransaction = transaction;
        });

        return createdTransaction;

    } finally {
        await session.endSession();
    }
};

// =====================================================
// GET SHOP TRANSACTIONS
// =====================================================


const getShopTransactions = async ({
    userId: authenticatedUserId,
    auth,
    shopId: requestedShopId,
    query = {}
}) => {
    const actorUserId = auth?._id || auth?.userId || authenticatedUserId;

    const ownerId = auth?.role === "staff"
        ? auth.ownerId
        : actorUserId;

    if (!ownerId || !isValidObjectId(ownerId)) {
        throw new ServiceError("Invalid owner ID", 400);
    }

    let filter = {
        owner: ownerId
    };

    if (auth?.role === "staff") {
        // Staff see every bill of their assigned shop, and no other shop.
        if (!isValidObjectId(auth.shopId)) {
            throw new ServiceError("Invalid shop ID", 400);
        }

        filter.shop = auth.shopId;

    } else if (requestedShopId === "all") {

        // Owner can see transactions from all their shops.
        const shops = await Shop.find({
            owner: ownerId
        }).select("_id").lean();

        if (shops.length === 0) {
            return {
                count: 0,
                transactions: [],
                total: 0,
                page: 1,
                pages: 0,
                summary: { activeCount: 0, voidCount: 0, totalSales: 0 }
            };
        }

        filter.shop = {
            $in: shops.map(shop => shop._id)
        };

    } else {

        // Normal shop-specific transaction view.
        if (!requestedShopId || !isValidObjectId(requestedShopId)) {
            throw new ServiceError("Invalid shop ID", 400);
        }

        await verifyShop({
            shopId: requestedShopId,
            ownerId
        });

        filter.shop = requestedShopId;
    }

    applyTransactionFilters({
        filter,
        query
    });

    const {
        page,
        limit,
        skip
    } = parsePagination({
        ...query,
        limit: query.limit || 100
    });

    // aggregate() does not convert string IDs, so cast a copy of the filter
    const match = Transaction.find().cast(Transaction, { ...filter });

    const [transactions, total, totals] = await Promise.all([
        Transaction.find(filter)
            .populate("customer", "name phone email")
            .populate("shop", "shopName shopAddress")
            .populate("items.product", "name price stock")
            .sort({
                billDate: -1,
                _id: -1
            })
            .skip(skip)
            .limit(limit),

        Transaction.countDocuments(filter),

        Transaction.aggregate([
            { $match: match },
            {
                $group: {
                    _id: "$status",
                    count: { $sum: 1 },
                    amount: { $sum: "$total" }
                }
            }
        ])
    ]);

    const active = totals.find((row) => row._id === "active");
    const voided = totals.find((row) => row._id === "void");

    const summary = {
        activeCount: active?.count || 0,
        voidCount: voided?.count || 0,
        totalSales: roundMoney(active?.amount || 0)
    };

    const pagination = buildPage(
        transactions,
        total,
        page,
        limit
    );

    return {
        count: transactions.length,
        transactions: pagination.items,
        total: pagination.total,
        page: pagination.page,
        pages: pagination.pages,
        summary
    };
};


// =====================================================
// VOID TRANSACTION
// OWNER ONLY
// =====================================================

const voidTransaction = async ({
    userId,
    transactionId,
    reason,
    auth
}) => {
    if (!isValidObjectId(transactionId)) {
        throw new ServiceError(
            "Transaction not found",
            404
        );
    }

    if (
        typeof reason !== "string" ||
        !reason.trim()
    ) {
        throw new ServiceError(
            "Void reason is required",
            400
        );
    }

    const session = await mongoose.startSession();

    let voidedTransaction = null;

    try {
        await session.withTransaction(async () => {
            // Atomically claim the active bill for voiding.
            const transaction =
                await Transaction.findOneAndUpdate(
                    {
                        _id: transactionId,
                        owner: userId,
                        status: "active"
                    },
                    {
                        $set: {
                            status: "void",
                            voidedAt: new Date(),
                            voidedBy: auth?._id || userId,
                            voidReason: reason.trim()
                        }
                    },
                    {
                        new: true,
                        session
                    }
                );

            if (!transaction) {
                const existing = await Transaction.findOne({
                    _id: transactionId,
                    owner: userId
                }).session(session);

                if (!existing) {
                    throw new ServiceError(
                        "Transaction not found",
                        404
                    );
                }

                throw new ServiceError(
                    "Transaction is already void",
                    400
                );
            }

            // ======================================
            // VERIFY SHOP
            // ======================================

            await verifyShop({
                shopId: transaction.shop,
                ownerId: userId,
                session
            });

            // ======================================
            // RESTORE STOCK
            // ======================================

            for (const item of transaction.items) {
                const updatedProduct =
                    await Product.findOneAndUpdate(
                        {
                            _id: item.product,
                            shop: transaction.shop,
                            owner: userId
                        },
                        {
                            $inc: {
                                stock: item.quantity
                            }
                        },
                        {
                            session,
                            new: true
                        }
                    );

                if (!updatedProduct) {
                    throw new ServiceError(
                        `Product not found while restoring stock: ${item.productName}`,
                        400
                    );
                }

                const previousStock =
                    updatedProduct.stock - item.quantity;

                await StockMovement.create(
                    [{
                        owner: userId,
                        shop: transaction.shop,
                        product: item.product,
                        transaction: transaction._id,
                        type: "void_return",
                        quantity: item.quantity,
                        previousStock,
                        newStock: updatedProduct.stock,
                        actor: auth?._id || userId,
                        actorName: auth?.name || "Owner",
                        note: `Void invoice ${transaction.invoiceNumber}`
                    }],
                    {
                        session
                    }
                );
            }

            // ======================================
            // UPDATE CUSTOMER TOTALS
            // ======================================

           
            if (transaction.customer) {
                const customerUpdate = await Customer.updateOne(
                    {
                        _id: transaction.customer,
                        shop: transaction.shop,
                        owner: userId
                    },
                    {
                        $inc: {
                            totalPurchase: -transaction.total,
                            totalTransactions: -1
                        }
                    },
                    {
                        session
                    }
                );

                if (customerUpdate.matchedCount === 0) {
                    throw new ServiceError("Customer not found", 404);
                }

                const customer = await Customer.findOne({
                    _id: transaction.customer,
                    shop: transaction.shop,
                    owner: userId
                }).session(session);

                if (customer) {
                    customer.totalPurchase = Math.max(
                        0,
                        customer.totalPurchase || 0
                    );

                    customer.totalTransactions = Math.max(
                        0,
                        customer.totalTransactions || 0
                    );

                    await customer.save({ session });
                }
            }


            // ======================================
            // AUDIT LOG
            // ======================================

            await logAudit(
                {
                    scope: makeAuditScope({
                        ownerId: userId,
                        shopId: transaction.shop,
                        actorId: auth?._id || userId,
                        auth
                    }),
                    action: "bill.void",
                    entity: "Transaction",
                    entityId: transaction._id,
                    summary: `Voided invoice ${transaction.invoiceNumber}`,
                    meta: {
                        invoiceNumber: transaction.invoiceNumber,
                        reason: reason.trim(),
                        total: transaction.total
                    }
                },
                session
            );

            voidedTransaction = transaction;
        });

        return voidedTransaction;

    } finally {
        await session.endSession();
    }
};



const getMonthlyTransactionReport = async ({
    userId,
    shopId,
    year,
    month
}) => {
    // ======================================
    // VALIDATE INPUT
    // ======================================

    if (!shopId) {
        throw new ServiceError("Shop ID is required", 400);
    }

    const reportYear = Number(year);
    const reportMonth = Number(month);

    if (
        !Number.isInteger(reportYear) ||
        reportYear < 2000 ||
        reportYear > 2100
    ) {
        throw new ServiceError("Invalid year", 400);
    }

    if (
        !Number.isInteger(reportMonth) ||
        reportMonth < 1 ||
        reportMonth > 12
    ) {
        throw new ServiceError("Month must be between 1 and 12", 400);
    }

    // ======================================
    // IST MONTH BOUNDARIES
    // ======================================

    const istOffset = 330 * 60 * 1000;

    const start = new Date(
        Date.UTC(reportYear, reportMonth - 1, 1) - istOffset
    );

    const end = new Date(
        Date.UTC(reportYear, reportMonth, 1) - istOffset
    );

    // ======================================
    // GET OWNER'S SHOPS
    // ======================================

    let shops;

    if (shopId === "all") {
        shops = await Shop.find({
            owner: userId
        })
            .select("_id shopName shopAddress")
            .sort({ shopName: 1 })
            .lean();

    } else {
        if (!isValidObjectId(shopId)) {
            throw new ServiceError("Invalid shop ID", 400);
        }

        await verifyShop({
            shopId,
            ownerId: userId
        });

        const shop = await Shop.findOne({
            _id: shopId,
            owner: userId
        })
            .select("_id shopName shopAddress")
            .lean();

        shops = shop ? [shop] : [];
    }

    if (shops.length === 0) {
        throw new ServiceError("No shops found", 404);
    }

    // ======================================
    // HELPER: CALCULATE TOTALS
    // ======================================

    const sum = (items, field) =>
        roundMoney(
            items.reduce(
                (total, item) =>
                    total + Number(item[field] || 0),
                0
            )
        );

    // ======================================
    // GENERATE REPORT FOR EACH SHOP
    // ======================================

    const shopReports = await Promise.all(
        shops.map(async (shop) => {

            const transactions = await Transaction.find({
                owner: userId,
                shop: shop._id,
                billDate: {
                    $gte: start,
                    $lt: end
                }
            })
                .populate("customer", "name phone email")
                .populate("items.product", "name price")
                .sort({
                    billDate: 1,
                    invoiceNumber: 1
                })
                .lean();

            const activeTransactions = transactions.filter(
                transaction => transaction.status === "active"
            );

            const voidedTransactions = transactions.filter(
                transaction => transaction.status === "void"
            );

            return {
                shop: {
                    id: shop._id,
                    shopName: shop.shopName,
                    shopAddress: shop.shopAddress
                },

                summary: {
                    active: {
                        count: activeTransactions.length,
                        totalSales: sum(activeTransactions, "total"),
                        totalPaid: sum(activeTransactions, "amountPaid"),
                        totalDue: sum(activeTransactions, "dueAmount")
                    },

                    voided: {
                        count: voidedTransactions.length,
                        totalAmount: sum(voidedTransactions, "total")
                    }
                },

                transactions
            };
        })
    );

    // ======================================
    // OVERALL SUMMARY
    // ======================================

    const allActive = shopReports.flatMap(
        report => report.transactions.filter(
            transaction => transaction.status === "active"
        )
    );

    const allVoided = shopReports.flatMap(
        report => report.transactions.filter(
            transaction => transaction.status === "void"
        )
    );

    return {
        year: reportYear,
        month: reportMonth,

        shopCount: shopReports.length,

        summary: {
            active: {
                count: allActive.length,
                totalSales: sum(allActive, "total"),
                totalPaid: sum(allActive, "amountPaid"),
                totalDue: sum(allActive, "dueAmount")
            },

            voided: {
                count: allVoided.length,
                totalAmount: sum(allVoided, "total")
            }
        },

        shops: shopReports
    };
};



// =====================================================
// EXPORT FILTER BUILDER
// OWNER ONLY
// =====================================================

const buildExportFilter = async ({
    userId,
    query = {}
}) => {
    const shopId = query.shopId;

    if (!shopId) {
        throw new ServiceError(
            "Shop ID is required",
            400
        );
    }

    if (!isValidObjectId(shopId)) {
        throw new ServiceError(
            "Invalid shop ID",
            400
        );
    }

    await verifyShop({
        shopId,
        ownerId: userId
    });

    const filter = {
        owner: userId,
        shop: shopId
    };

    applyTransactionFilters({
        filter,
        query
    });

    return filter;
};

// =====================================================
// EXPORTS
// =====================================================

module.exports = {
    createTransaction,
    getShopTransactions,
    voidTransaction,
    buildExportFilter,
    getMonthlyTransactionReport
};