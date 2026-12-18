const userModel = require("../models/userModel");
const db = require("../config/db");

async function getUserById(userId) {
    return await userModel.getUserById(userId);
}

async function getCoaches() {
    const [rows] = await db.query(
        `SELECT UserID, firstName, lastName FROM user WHERE role = 'Coach' AND isActive = TRUE ORDER BY lastName`
    );
    return rows;
}

async function getRecruiters() {
    const [rows] = await db.query(
        `SELECT UserID, firstName, lastName FROM user WHERE role = 'Recruiter' AND isActive = TRUE ORDER BY lastName`
    );
    return rows;
}

module.exports = {
    getUserById,
    getCoaches,
    getRecruiters,
    
};


