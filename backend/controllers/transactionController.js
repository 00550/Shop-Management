
const Transaction = require("../models/Transaction");
const User = require("../models/User");
const Staff = require("../models/Staff");

const {
    createTransaction,
    getShopTransactions,
    voidTransaction,
    buildExportFilter,
    getMonthlyTransactionReport
} = require("../services/transactionService");

// =====================================================
// CREATE TRANSACTION
// =====================================================

const createTransactionController = async (req, res, next) => {
    try {
        const transaction = await createTransaction({
            userId: req.user._id,
            auth: req.user,
            payload: req.body
        });

        return res.status(201).json({
            message: "Bill saved successfully",
            transaction
        });

    } catch (error) {
        if (!error.statusCode) {
            error.clientMessage = "Failed to save bill";
        }

        return next(error);
    }
};

// =====================================================
// GET SHOP TRANSACTIONS
// =====================================================

const getTransactionsController = async (req, res, next) => {
    try {
        const result = await getShopTransactions({
            userId: req.user._id,
            auth: req.user,
            shopId: req.query.shopId,
            query: req.query
        });

        return res.json(result);

    } catch (error) {
        if (!error.statusCode) {
            error.clientMessage = "Failed to fetch transactions";
        }

        return next(error);
    }
};

// =====================================================
// VOID TRANSACTION
// =====================================================

const voidTransactionController = async (req, res, next) => {
    try {
        const transaction = await voidTransaction({
            userId: req.user._id,
            transactionId: req.params.id,
            reason: req.body.reason,
            auth: req.user
        });

        return res.json({
            message: "Bill voided successfully",
            transaction
        });

    } catch (error) {
        if (!error.statusCode) {
            error.clientMessage = "Failed to void bill";
        }

        return next(error);
    }
};

// =====================================================
// CSV HELPERS
// =====================================================

const escapeCsv = (value) => {
    if (value === null || value === undefined) {
        return '""';
    }

    const text = String(value);

    return `"${text.replace(/"/g, '""')}"`;
};

// Format bill date in Indian Standard Time.
const formatDate = (date) => {
    if (!date) {
        return "";
    }

    const parsedDate = new Date(date);

    if (!Number.isFinite(parsedDate.getTime())) {
        return "";
    }

    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23"
    }).formatToParts(parsedDate);

    const values = {};

    for (const part of parts) {
        if (part.type !== "literal") {
            values[part.type] = part.value;
        }
    }

    return `${values.year}-${values.month}-${values.day} ${values.hour}:${values.minute}:${values.second}`;
};

const formatItems = (items = []) => {
    return items.map((item) => {
        return `${item.productName} x ${item.quantity}`;
    }).join("; ");
};

const writeCsvLine = async (res, values) => {
    if (res.destroyed || res.writableEnded) {
        return false;
    }

    const line =
        values.map(escapeCsv).join(",") + "\r\n";

    if (res.write(line)) {
        return true;
    }

    await new Promise((resolve, reject) => {
        const cleanup = () => {
            res.off("drain", onDrain);
            res.off("error", onError);
            res.off("close", onClose);
        };

        const onDrain = () => {
            cleanup();
            resolve();
        };

        const onError = (error) => {
            cleanup();
            reject(error);
        };

        const onClose = () => {
            cleanup();
            resolve();
        };

        res.once("drain", onDrain);
        res.once("error", onError);
        res.once("close", onClose);
    });

    return !res.destroyed && !res.writableEnded;
};

// =====================================================
// EXPORT TRANSACTIONS CSV
// GET /api/transactions/export.csv
// OWNER ONLY
// =====================================================

const exportTransactionsController = async (req, res, next) => {
    let cursor = null;

    try {
        const filter = await buildExportFilter({
            userId: req.user._id,
            query: req.query
        });

        res.setHeader(
            "Content-Type",
            "text/csv; charset=utf-8"
        );

        res.setHeader(
            "Content-Disposition",
            'attachment; filename="sales-register.csv"'
        );

        res.setHeader(
            "Cache-Control",
            "no-store"
        );

        // UTF-8 BOM helps Excel display text correctly.
        res.write("\uFEFF");

        const headers = [
            "invoice",
            "date",
            "customer",
            "items summary",
            "subtotal",
            "discount",
            "gst",
            "total",
            "paid",
            "due",
            "payment method",
            "status",
            "billed by"
        ];

        const headerWritten = await writeCsvLine(
            res,
            headers
        );

        if (!headerWritten) {
            return;
        }

        // ==========================================
        // OWNER NAME
        // ==========================================

        const owner = await User.findById(req.user._id)
            .select("name")
            .lean();

        const creatorNames = new Map();

        if (owner) {
            creatorNames.set(
                owner._id.toString(),
                owner.name
            );
        }

        // ==========================================
        // DATABASE CURSOR
        // ==========================================

        cursor = Transaction.find(filter)
            .select(
                "invoiceNumber billDate customerName customerPhone items subtotal discount gst total amountPaid dueAmount paymentMethod status createdBy"
            )
            .sort({
                billDate: -1,
                _id: -1
            })
            .lean()
            .cursor({
                batchSize: 500
            });

        const BATCH_SIZE = 500;

        let batch = [];

        // ==========================================
        // PROCESS CSV BATCH
        // ==========================================

        const processBatch = async (transactions) => {
            if (res.destroyed || res.writableEnded) {
                return false;
            }

            // Resolve staff IDs not already cached.
            const staffIds = [
                ...new Set(
                    transactions
                        .map((transaction) =>
                            transaction.createdBy?.toString()
                        )
                        .filter((id) =>
                            id && !creatorNames.has(id)
                        )
                )
            ];

            if (staffIds.length > 0) {
                const staffMembers = await Staff.find({
                    _id: {
                        $in: staffIds
                    },
                    ownerId: req.user._id,
                    shopId: filter.shop
                })
                    .select("_id name")
                    .lean();

                staffMembers.forEach((staff) => {
                    creatorNames.set(
                        staff._id.toString(),
                        staff.name
                    );
                });

                // Cache IDs that could not be resolved.
                staffIds.forEach((id) => {
                    if (!creatorNames.has(id)) {
                        creatorNames.set(id, "Unknown");
                    }
                });
            }

            // ======================================
            // WRITE ROWS
            // ======================================

            for (const transaction of transactions) {
                if (res.destroyed || res.writableEnded) {
                    return false;
                }

                const customer = transaction.customerPhone
                    ? `${transaction.customerName} (${transaction.customerPhone})`
                    : transaction.customerName;

                const creatorId = transaction.createdBy
                    ? transaction.createdBy.toString()
                    : null;

                const billedBy = creatorId
                    ? creatorNames.get(creatorId) || "Unknown"
                    : "Unknown";

                const row = [
                    transaction.invoiceNumber,
                    formatDate(transaction.billDate),
                    customer,
                    formatItems(transaction.items),
                    transaction.subtotal,
                    transaction.discount,
                    transaction.gst,
                    transaction.total,
                    transaction.amountPaid,
                    transaction.dueAmount,
                    transaction.paymentMethod,
                    transaction.status,
                    billedBy
                ];

                const written = await writeCsvLine(
                    res,
                    row
                );

                if (!written) {
                    return false;
                }
            }

            return true;
        };

        // ==========================================
        // STREAM BATCHES
        // ==========================================

        for await (const transaction of cursor) {
            if (res.destroyed || res.writableEnded) {
                return;
            }

            batch.push(transaction);

            if (batch.length >= BATCH_SIZE) {
                const processed = await processBatch(batch);

                batch = [];

                if (!processed) {
                    return;
                }
            }
        }

        // Process remaining records.
        if (batch.length > 0) {
            const processed = await processBatch(batch);

            if (!processed) {
                return;
            }
        }

        if (!res.destroyed && !res.writableEnded) {
            return res.end();
        }

    } catch (error) {
        if (res.headersSent) {
            return res.destroy(error);
        }

        if (!error.statusCode) {
            error.clientMessage = "Failed to export transactions";
        }

        return next(error);

    } finally {
        if (cursor) {
            await cursor.close().catch(() => {});
        }
    }
};


const monthlyTransactionReportController = async (req, res, next) => {
    try {
        const report = await getMonthlyTransactionReport({
            userId: req.user._id,
            shopId: req.query.shopId,
            year: req.query.year,
            month: req.query.month
        });

        return res.json({
            message: "Monthly report generated successfully",
            report
        });

    } catch (error) {
        if (!error.statusCode) {
            error.clientMessage = "Failed to generate monthly report";
        }

        return next(error);
    }
};


// =====================================================
// EXPORTS
// =====================================================

module.exports = {
    createTransactionController,
    getTransactionsController,
    voidTransactionController,
    exportTransactionsController
};

module.exports = {
    createTransactionController,
    getTransactionsController,
    voidTransactionController,
    exportTransactionsController,
    monthlyTransactionReportController
};
