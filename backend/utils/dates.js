
const IST_OFFSET = 330;

// ==========================================
// TODAY IN IST
// ==========================================

const todayIST = () => {

    const parts = new Intl.DateTimeFormat(
        "en-CA",
        {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }
    ).formatToParts(new Date());

    const values = {};

    for (const part of parts) {
        if (part.type !== "literal") {
            values[part.type] = part.value;
        }
    }

    return `${values.year}-${values.month}-${values.day}`;
};

// ==========================================
// VALIDATE DATE
// ==========================================

const validateDate = (date) => {

    if (
        typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        throw new Error("Invalid date format. Use YYYY-MM-DD");
    }

    const [year, month, day] =
        date.split("-").map(Number);

    const parsed = new Date(
        Date.UTC(year, month - 1, day)
    );

    if (
        parsed.getUTCFullYear() !== year ||
        parsed.getUTCMonth() !== month - 1 ||
        parsed.getUTCDate() !== day
    ) {
        throw new Error("Invalid calendar date");
    }

    return parsed;
};

// ==========================================
// IST DAY RANGE
// ==========================================

const dayRangeIST = (date) => {

    const parsedDate = validateDate(date);

    const start = new Date(
        parsedDate.getTime() -
        IST_OFFSET * 60 * 1000
    );

    const end = new Date(
        start.getTime() +
        24 * 60 * 60 * 1000
    );

    return {
        start,
        end
    };
};

// ==========================================
// RANGE FROM QUERY
// ==========================================

const rangeFromQuery = (from, to) => {

    const defaultDate = todayIST();

    const startDate = from || defaultDate;
    const endDate = to || defaultDate;

    const startRange = dayRangeIST(startDate);
    const endRange = dayRangeIST(endDate);

    if (startRange.start > endRange.start) {
        throw new Error(
            "From date cannot be after to date"
        );
    }

    return {
        start: startRange.start,
        end: endRange.end
    };
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
    todayIST,
    dayRangeIST,
    rangeFromQuery
};
