
const {
    registerOwner,
    loginUser
} = require("../services/auth.service");

// =====================================================
// TEST AUTH
// =====================================================

const testAuthController = (req, res) => {
    return res.json({
        message: "Auth route is working"
    });
};

// =====================================================
// REGISTER OWNER
// =====================================================

const registerOwnerController = async (
    req,
    res,
    next
) => {
    try {
        const user = await registerOwner(req.body);

        return res.status(201).json({
            message:
                "Owner account created successfully",

            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role
            }
        });
    } catch (error) {
        if (
            error.code === 11000
        ) {
            error.statusCode = 400;
            error.message =
                "Email already registered";
        }

        if (
            error.name === "ValidationError"
        ) {
            error.statusCode = 400;

            error.message =
                Object.values(error.errors)
                    .map(err => err.message)
                    .join(", ");
        }

        if (!error.statusCode) {
            error.clientMessage =
                "Failed to create account";
        }

        return next(error);
    }
};

// =====================================================
// LOGIN
// =====================================================

const loginController = async (
    req,
    res,
    next
) => {
    try {
        const {
            token,
            user
        } = await loginUser(req.body);

        return res.json({
            message: "Login successful",

            token,

            user: {
                id: user.id,
                name: user.name,
                username: user.username,
                email: user.email,
                phone: user.phone,
                role: user.role,
                ownerId: user.ownerId,
                shopId: user.shopId,
                status: user.status
            }
        });
    } catch (error) {
        if (!error.statusCode) {
            error.clientMessage =
                "Failed to login";
        }

        return next(error);
    }
};

module.exports = {
    testAuthController,
    registerOwnerController,
    loginController
};
