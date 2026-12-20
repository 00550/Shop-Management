
const express = require("express");

const {
    testAuthController,
    registerOwnerController,
    loginController
} = require("../controllers/auth.controller");

const router = express.Router();

router.get(
    "/test",
    testAuthController
);

router.post(
    "/register",
    registerOwnerController
);

router.post(
    "/login",
    loginController
);

module.exports = router;
