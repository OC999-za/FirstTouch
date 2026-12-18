const db = require("../config/db");

async function getUserById(userId) {
    const [rows] = await db.query(
        `
        SELECT UserID, firstName, lastName, email, role, phoneNumber, isActive
        FROM user         WHERE UserID = ?
        `,
        [userId]
    );
    return rows[0] || null;
}

module.exports = {
    getUserById,
};


