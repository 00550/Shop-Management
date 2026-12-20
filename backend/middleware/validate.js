const validate = (schema) => {
    return (req, res, next) => {

        const result = schema.safeParse(req.body);

        if (!result.success) {

            const firstIssue = result.error.issues[0];

            return res.status(400).json({
                message:
                    firstIssue.message
            });
        }

        // Replace the request body with the
        // validated/coerced data.
        req.body = result.data;

        next();
    };
};


module.exports = validate;