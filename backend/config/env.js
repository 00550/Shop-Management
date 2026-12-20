const requiredEnv = [
    "MONGO_URI",
    "JWT_SECRET"
];

const missingEnv = requiredEnv.filter((key) => {
    return !process.env[key] || process.env[key].trim() === "";
});

if (missingEnv.length > 0) {
    console.error(
        `Missing required environment variables: ${missingEnv.join(", ")}`
    );

    process.exit(1);
}

module.exports = {
    PORT: process.env.PORT || 5000,
    MONGO_URI: process.env.MONGO_URI,
    JWT_SECRET: process.env.JWT_SECRET,
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "1d"
};