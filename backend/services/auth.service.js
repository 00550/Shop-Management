
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const Staff = require("../models/Staff");


class ServiceError extends Error {

    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
    }

}


// =====================================================
// REGISTER OWNER
// =====================================================

const registerOwner = async ({
    name,
    email,
    phone,
    password
}) => {

    if (!name || !email || !password) {
        throw new ServiceError(
            "Name, email and password are required",
            400
        );
    }


    const trimmedName = name.trim();

    const normalizedEmail =
        email.trim().toLowerCase();

    const trimmedPhone = phone
        ? phone.trim()
        : "";


    if (!trimmedName) {
        throw new ServiceError(
            "Name cannot be empty",
            400
        );
    }


    if (!normalizedEmail) {
        throw new ServiceError(
            "Email cannot be empty",
            400
        );
    }


    if (password.length < 6) {
        throw new ServiceError(
            "Password must be at least 6 characters",
            400
        );
    }


    const existingUser =
        await User.findOne({
            email: normalizedEmail
        });


    if (existingUser) {
        throw new ServiceError(
            "Email already registered",
            400
        );
    }


    const hashedPassword =
        await bcrypt.hash(
            password,
            10
        );


    const user = await User.create({

        name: trimmedName,

        email: normalizedEmail,

        phone: trimmedPhone,

        password: hashedPassword,

        role: "owner",

        status: "active"

    });


    return user;
};


// =====================================================
// LOGIN
// =====================================================
//
// The same login endpoint supports:
//
// Owner:
//     email + password
//
// Staff:
//     username + password
//
// The controller can continue sending:
//     loginUser({ email, password })
// =====================================================

const loginUser = async ({
    email,
    password
}) => {

    if (!email || !password) {
        throw new ServiceError(
            "Email/username and password are required",
            400
        );
    }


    const identifier =
        email.trim().toLowerCase();


    if (!identifier) {
        throw new ServiceError(
            "Email/username is required",
            400
        );
    }


    if (!process.env.JWT_SECRET) {
        throw new ServiceError(
            "JWT configuration is missing",
            500
        );
    }


    // =================================================
    // TRY OWNER LOGIN
    // =================================================

    const user = await User.findOne({
        email: identifier
    });


    if (user) {

        if (user.status !== "active") {
            throw new ServiceError(
                "Account is inactive",
                403
            );
        }


        const passwordMatch =
            await bcrypt.compare(
                password,
                user.password
            );


        if (!passwordMatch) {
            throw new ServiceError(
                "Invalid email or password",
                401
            );
        }


        const token =
            jwt.sign(
                {
                    userId: user._id,
                    role: "owner",

                    // Present for a consistent auth shape.
                    ownerId: user._id,

                    // Owner is not tied to one shop.
                    shopId: null
                },
                process.env.JWT_SECRET,
                {
                    expiresIn:
                        process.env.JWT_EXPIRES_IN ||
                        "7d"
                }
            );


        return {
            token,

            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: "owner",
                status: user.status
            }
        };
    }


    // =================================================
    // TRY STAFF LOGIN
    // =================================================

    const staff =
        await Staff.findOne({
            username: identifier
        }).select("+password");


    if (!staff) {
        throw new ServiceError(
            "Invalid email/username or password",
            401
        );
    }


    // Check status before allowing the login.
    if (staff.status !== "active") {
        throw new ServiceError(
            "Staff account is inactive",
            403
        );
    }


    const passwordMatch =
        await bcrypt.compare(
            password,
            staff.password
        );


    if (!passwordMatch) {
        throw new ServiceError(
            "Invalid email/username or password",
            401
        );
    }


    const token =
        jwt.sign(
            {
                userId: staff._id,

                role: "staff",

                ownerId: staff.ownerId,

                shopId: staff.shopId
            },
            process.env.JWT_SECRET,
            {
                expiresIn:
                    process.env.JWT_EXPIRES_IN ||
                    "7d"
            }
        );


    return {
        token,

        user: {
            id: staff._id,
            name: staff.name,
            username: staff.username,
            email: staff.email,
            phone: staff.phone,
            role: "staff",
            ownerId: staff.ownerId,
            shopId: staff.shopId,
            status: staff.status
        }
    };
};


module.exports = {
    registerOwner,
    loginUser
};
