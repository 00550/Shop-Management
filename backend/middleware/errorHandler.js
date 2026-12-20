
const errorHandler = (err, req, res, next) => {

    console.error(
        `${req.method} ${req.originalUrl}`,
        err
    );

    // If Express has already started sending the response,
    // let Express handle the remaining response lifecycle.
    if (res.headersSent) {
        return next(err);
    }

    // ServiceError / known application errors
    if (
        err.statusCode &&
        err.statusCode >= 400 &&
        err.statusCode < 500
    ) {

        return res.status(err.statusCode).json({
            message: err.message
        });
    }

    // Unexpected server errors
    return res.status(500).json({
        message: "Internal server error"
    });
};

module.exports = errorHandler;
