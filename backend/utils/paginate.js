
const parsePagination = (query = {}) => {

    let page = Number.parseInt(query.page, 10);
    let limit = Number.parseInt(query.limit, 10);

    if (!Number.isInteger(page) || page < 1) {
        page = 1;
    }

    if (!Number.isInteger(limit) || limit < 1) {
        limit = 50;
    }

    limit = Math.min(limit, 200);

    const skip = (page - 1) * limit;

    return {
        page,
        limit,
        skip
    };
};

// ==========================================
// BUILD PAGINATION RESPONSE
// ==========================================

const buildPage = (
    items,
    total,
    page,
    limit
) => {

    return {
        items,
        total,
        page,
        pages: Math.ceil(total / limit)
    };
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
    parsePagination,
    buildPage
};
