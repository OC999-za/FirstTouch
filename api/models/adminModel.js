const db = require("../config/db");
//get all pending registrations
async function getPendingRegistrations() {
    //var query= "pending";
    //SQL query with only values to be dislplayed on the UI
    const sql = `
        SELECT
            u.UserID,
            CONCAT(u.firstName, ' ', u.lastName) AS fullName,
            u.role,
            u.email,
            u.registrationStatus,
            u.createdAt AS submittedAt,

            p.primaryPosition,
            p.playerImageURL,
            t.teamName,

            c.schoolName,

            r.organisation,

            CONCAT(coachUser.firstName, ' ', coachUser.lastName) AS submittedBy

        FROM user u

        LEFT JOIN player p
            ON u.UserID = p.PlayerID

        LEFT JOIN team t
            ON p.TeamID = t.TeamID

        LEFT JOIN coach c
            ON u.UserID = c.CoachID

        LEFT JOIN recruiter r
            ON u.UserID = r.RecruiterID

        /* Find the coach who registered the player */
        LEFT JOIN coach submittingCoach
            ON p.CoachID = submittingCoach.CoachID

        LEFT JOIN user coachUser
            ON submittingCoach.CoachID = coachUser.UserID

        ORDER BY u.createdAt DESC;
        `;
    //Parametized query
    const [rows] = await db.execute(sql);
    //only return 1 user 
    return rows;
}

async function getRegistrationById(userId) {
    const sql = `
        SELECT
            u.UserID,
            u.firstName,
            u.lastName,
            u.role,
            u.email,
            u.phoneNumber,
            u.registrationStatus,
            u.createdAt AS submittedAt,

            p.primaryPosition,
            p.playerImageURL,
            p.jerseyNumber,
            p.heightinCM,
            p.WeightinKg,
            p.preferredFoot,
            p.guardianContactNumber,
            p.guardianEmail,
            TIMESTAMPDIFF(YEAR, p.dateOfBirth, CURDATE()) AS age,
            t.teamName,

            c.schoolName,

            r.organisation,

            CONCAT(coachUser.firstName, ' ', coachUser.lastName) AS submittedBy

        FROM user u

        LEFT JOIN player p
            ON u.UserID = p.PlayerID

        LEFT JOIN team t
            ON p.TeamID = t.TeamID

        LEFT JOIN coach c
            ON u.UserID = c.CoachID

        LEFT JOIN recruiter r
            ON u.UserID = r.RecruiterID

        LEFT JOIN coach submittingCoach
            ON p.CoachID = submittingCoach.CoachID

        LEFT JOIN user coachUser
            ON submittingCoach.CoachID = coachUser.UserID

        WHERE u.UserID = ?;
    `;

    const [rows] = await db.execute(sql, [userId]);

    return rows[0];
}

//update registration status
async function updateRegistrationStatus(userId, status) {
    //sql query
    const sql = `
        UPDATE user         SET registrationStatus = ?
        WHERE UserID = ?;
    `;
    //parametized query
    const [result] = await db.execute(sql,[status,userId]);

    return result;
}

//Calculated queries
async function getReportMetrics() {

    //Number of pending registrations
    const [pending] = await db.query(`
        SELECT COUNT(*) AS totalPending
        FROM user         WHERE registrationStatus = 'Pending'
    `);

    //Number of active accounts
    const [active] = await db.query(`
        SELECT COUNT(*) AS totalActive
        FROM user         WHERE isActive = TRUE
    `);

    //Number of suspended accounts
    const [suspended] = await db.query(`
        SELECT COUNT(*) AS totalSuspended
        FROM user         WHERE isActive = FALSE
    `);

    //Number of current month registrations
    const [currentMonth] = await db.query(`
        SELECT COUNT(*) AS totalCurrent
        FROM user         WHERE MONTH(createdAt) = MONTH(CURDATE())
        AND YEAR(createdAt) = YEAR(CURDATE())
    `);

    //Number of previous month registrations
    const [previousMonth] = await db.query(`
        SELECT COUNT(*) AS totalPrevious
        FROM user         WHERE MONTH(createdAt) = MONTH(DATE_SUB(CURDATE(), INTERVAL 1 MONTH))
        AND YEAR(createdAt) = YEAR(DATE_SUB(CURDATE(), INTERVAL 1 MONTH))
    `);

    //Number of shortlisted players today
    const [shortlistedToday] = await db.query(`
        SELECT COUNT(*) AS totalShortlisted
        FROM recruitershortlist         WHERE DATE(createdAt) = CURDATE()
    `);

    //Number of users per role
    const [roles] = await db.query(`
        SELECT
            role,
            COUNT(*) AS total
        FROM user         GROUP BY role
    `);
    //number of new users monthly
    const [monthlyRegistrations] = await db.query(`
        SELECT
            MONTH(createdAt) AS monthNumber,
            DATE_FORMAT(createdAt, '%b') AS month,
            COUNT(*) AS users
        FROM user         GROUP BY MONTH(createdAt), DATE_FORMAT(createdAt,'%b')
        ORDER BY MONTH(createdAt)
    `);
    //x-axis for line graph
    const months = [
        "Jan","Feb","Mar","Apr","May","Jun",
        "Jul","Aug","Sep","Oct","Nov","Dec"
    ];

    const monthlyData = months.map((month, index) => {
     const found = monthlyRegistrations.find(
        item => item.monthNumber === index + 1
    );

    return {
        month,
        users: found ? found.users : 0
    };
});

 // Registration status distribution
    const [registrationStatus] = await db.query(`
    SELECT
        registrationStatus AS status,
        COUNT(*) AS total
    FROM user     GROUP BY registrationStatus
    `);

    return {
        //retrieving report data stored at index 0 
        pendingRegistrations: pending[0].totalPending,
        activeAccounts: active[0].totalActive,
        suspendedAccounts: suspended[0].totalSuspended,
        currentMonthUsers: currentMonth[0].totalCurrent,
        previousMonthUsers: previousMonth[0].totalPrevious,
        shortlistedPlayersToday: shortlistedToday[0].totalShortlisted,
        usersByRole: roles,
        monthlyRegistrations: monthlyData,
        registrationStatus

    }; 

}
async function getPlatformActivity() {
    const [teams] = await db.query("SELECT COUNT(*) AS count FROM team");
    const [matches] = await db.query("SELECT COUNT(*) AS count FROM `match`");
    const [videosUploaded] = await db.query("SELECT COUNT(*) AS count FROM media");
    const [videosApproved] = await db.query("SELECT COUNT(*) AS count FROM media WHERE UploadStatus = 'Approved'");
    const [videosRejected] = await db.query("SELECT COUNT(*) AS count FROM media WHERE UploadStatus = 'Rejected'");
    return {
        teams: teams[0].count,
        matches: matches[0].count,
        videosUploaded: videosUploaded[0].count,
        videosApproved: videosApproved[0].count,
        videosRejected: videosRejected[0].count,
    };
}

async function getTransferActivity() {
    const [total] = await db.query("SELECT COUNT(*) AS count FROM transfer");
    const [approved] = await db.query("SELECT COUNT(*) AS count FROM transfer WHERE status = 'approved'");
    const [rejected] = await db.query("SELECT COUNT(*) AS count FROM transfer WHERE status = 'rejected'");
    const completed = approved[0].count + rejected[0].count;
    const successRate = total[0].count > 0 ? (approved[0].count / total[0].count) * 100 : 0;
    return {
        totalTransfers: total[0].count,
        approved: approved[0].count,
        rejected: rejected[0].count,
        successRate: parseFloat(successRate.toFixed(2)),
    };
}

async function getAllUsers() {
    const sql = `
        SELECT UserID, firstName, lastName, email, role, isActive, createdAt
        FROM user
        ORDER BY createdAt DESC
    `;
    const [rows] = await db.execute(sql);
    return rows;
}

async function updateUserStatus(userId, isActive) {
    const sql = `UPDATE user SET isActive = ? WHERE UserID = ?`;
    await db.execute(sql, [isActive, userId]);
}

async function updateUserRole(userId, role) {
    const sql = `UPDATE user SET role = ? WHERE UserID = ?`;
    await db.execute(sql, [role, userId]);
}

async function getActivityLog({ search, type, limit = 20, offset = 0 }) {
    const like = `%${search || ''}%`;

    // Helper to run a query with parameters
    const runQuery = async (sql, params = []) => {
        try {
            const [rows] = await db.execute(sql, params);
            return rows;
        } catch (err) {
            console.error("Activity log query error:", err);
            return [];
        }
    };

    // ── 1. User registrations ──
    const registrationsSQL = `
        SELECT
            'registration' AS type,
            'User registered' AS action,
            CONCAT(u.firstName, ' ', u.lastName) AS user,
            u.createdAt AS timestamp,
            CONCAT('Role: ', u.role) AS details,
            u.UserID AS id
        FROM \`user\` u
        WHERE u.registrationStatus IS NOT NULL
        ${search ? `AND (CONCAT(u.firstName, ' ', u.lastName) LIKE ? OR u.role LIKE ?)` : ''}
    `;

    // ── 2. Match creations ──
    const matchesSQL = `
        SELECT
            'match_creation' AS type,
            'Match recorded' AS action,
            CONCAT(coachUser.firstName, ' ', coachUser.lastName) AS user,
            m.createdAt AS timestamp,
            CONCAT('vs ', m.opponentName) AS details,
            m.MatchID AS id
        FROM \`match\` m
        JOIN \`coach\` c ON m.CoachID = c.CoachID
        JOIN \`user\` coachUser ON c.CoachID = coachUser.UserID
        ${search ? `WHERE CONCAT(coachUser.firstName, ' ', coachUser.lastName) LIKE ? OR m.opponentName LIKE ?` : ''}
    `;

    // ── 3. Video uploads ──
    const videosSQL = `
        SELECT
            'video_upload' AS type,
            'Video uploaded' AS action,
            CONCAT(u.firstName, ' ', u.lastName) AS user,
            m.UploadedAt AS timestamp,
            CONCAT(m.Title, ' (', m.MediaType, ')') AS details,
            m.MediaID AS id
        FROM \`media\` m
        JOIN \`user\` u ON m.UploadedByCoach = u.UserID
        ${search ? `WHERE CONCAT(u.firstName, ' ', u.lastName) LIKE ? OR m.Title LIKE ? OR m.MediaType LIKE ?` : ''}
    `;

    // ── 4. Video approvals ──
    const approvalsSQL = `
        SELECT
            'video_approval' AS type,
            'Video approved' AS action,
            CONCAT(u.firstName, ' ', u.lastName) AS user,
            m.ApprovedAt AS timestamp,
            CONCAT(m.Title, ' (', m.MediaType, ')') AS details,
            m.MediaID AS id
        FROM \`media\` m
        JOIN \`user\` u ON m.UploadedByCoach = u.UserID
        WHERE m.UploadStatus = 'Approved' AND m.ApprovedAt IS NOT NULL
        ${search ? `AND (CONCAT(u.firstName, ' ', u.lastName) LIKE ? OR m.Title LIKE ? OR m.MediaType LIKE ?)` : ''}
    `;

    // ── 5. Video rejections ──
    const rejectionsSQL = `
        SELECT
            'video_rejection' AS type,
            'Video rejected' AS action,
            CONCAT(u.firstName, ' ', u.lastName) AS user,
            CONCAT(m.Title, ' (', m.MediaType, ' - Reason: ', m.RejectionReason, ')') AS details,
            m.MediaID AS id
        FROM \`media\` m
        JOIN \`user\` u ON m.UploadedByCoach = u.UserID
        WHERE m.UploadStatus = 'Rejected'
        ${search ? `AND (CONCAT(u.firstName, ' ', u.lastName) LIKE ? OR m.Title LIKE ? OR m.MediaType LIKE ? OR m.RejectionReason LIKE ?)` : ''}
    `;

    // ── 6. Transfer: requested ──
    const transferRequestedSQL = `
        SELECT
            'transfer_requested' AS type,
            'Transfer requested' AS action,
            CONCAT(rec.firstName, ' ', rec.lastName) AS user,
            t.requestedAt AS timestamp,
            CONCAT('Player: ', p.firstName, ' ', p.lastName, ' from coach ', coach.firstName, ' ', coach.lastName) AS details,
            t.TransferID AS id
        FROM \`transfer\` t
        JOIN \`user\` rec ON t.recruiterId = rec.UserID
        JOIN \`user\` p ON t.playerId = p.UserID
        JOIN \`user\` coach ON t.coachId = coach.UserID
        WHERE t.requestedAt IS NOT NULL
        ${search ? `AND (CONCAT(rec.firstName, ' ', rec.lastName) LIKE ? OR CONCAT(p.firstName, ' ', p.lastName) LIKE ? OR CONCAT(coach.firstName, ' ', coach.lastName) LIKE ?)` : ''}
    `;

    // ── 7. Transfer: clearance uploaded ──
    const clearanceUploadedSQL = `
        SELECT
            'clearance_uploaded' AS type,
            'Clearance letter uploaded' AS action,
            CONCAT(coach.firstName, ' ', coach.lastName) AS user,
            t.clearanceUploadedAt AS timestamp,
            CONCAT('For player ', p.firstName, ' ', p.lastName, ' (recruiter: ', rec.firstName, ' ', rec.lastName, ')') AS details,
            t.TransferID AS id
        FROM \`transfer\` t
        JOIN \`user\` coach ON t.coachId = coach.UserID
        JOIN \`user\` p ON t.playerId = p.UserID
        JOIN \`user\` rec ON t.recruiterId = rec.UserID
        WHERE t.clearanceUploadedAt IS NOT NULL
        ${search ? `AND (CONCAT(coach.firstName, ' ', coach.lastName) LIKE ? OR CONCAT(p.firstName, ' ', p.lastName) LIKE ? OR CONCAT(rec.firstName, ' ', rec.lastName) LIKE ?)` : ''}
    `;

    // ── 8. Transfer: approved ──
    const transferApprovedSQL = `
        SELECT
            'transfer_approved' AS type,
            'Transfer approved' AS action,
            CONCAT(admin.firstName, ' ', admin.lastName) AS user,
            t.completedAt AS timestamp,
            CONCAT('Transfer for ', p.firstName, ' ', p.lastName, ' approved') AS details,
            t.TransferID AS id
        FROM \`transfer\` t
        JOIN \`user\` p ON t.playerId = p.UserID
        LEFT JOIN \`user\` admin ON admin.role = 'Admin' AND admin.isActive = TRUE
        WHERE t.status = 'approved' AND t.completedAt IS NOT NULL
        ${search ? `AND (CONCAT(p.firstName, ' ', p.lastName) LIKE ?)` : ''}
    `;

    // ── 9. Transfer: rejected ──
    const transferRejectedSQL = `
        SELECT
            'transfer_rejected' AS type,
            'Transfer rejected' AS action,
            CONCAT(admin.firstName, ' ', admin.lastName) AS user,
            t.updatedAt AS timestamp,
            CONCAT('Transfer for ', p.firstName, ' ', p.lastName, ' rejected. Reason: ', t.adminNote) AS details,
            t.TransferID AS id
        FROM \`transfer\` t
        JOIN \`user\` p ON t.playerId = p.UserID
        LEFT JOIN \`user\` admin ON admin.role = 'Admin' AND admin.isActive = TRUE
        WHERE t.status = 'rejected'
        ${search ? `AND (CONCAT(p.firstName, ' ', p.lastName) LIKE ? OR t.adminNote LIKE ?)` : ''}
    `;

    // ── Execute all queries ──
    const params = search ? [like, like] : [];
    const [regs, matches, vids, approvals, rejs, reqs, clears, apprTrans, rejTrans] = await Promise.all([
        runQuery(registrationsSQL, params),
        runQuery(matchesSQL, params),
        runQuery(videosSQL, params),
        runQuery(approvalsSQL, params),
        runQuery(rejectionsSQL, params),
        runQuery(transferRequestedSQL, params),
        runQuery(clearanceUploadedSQL, params),
        runQuery(transferApprovedSQL, params),
        runQuery(transferRejectedSQL, params),
    ]);

    // Combine all
    let all = [...regs, ...matches, ...vids, ...approvals, ...rejs, ...reqs, ...clears, ...apprTrans, ...rejTrans];
    // Sort by timestamp descending
    all.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    // Apply pagination
    const total = all.length;
    const paginated = all.slice(offset, offset + limit);

    return { total, logs: paginated };
}

async function clearPlayerTransferHistory(playerId) {
    const [playerRows] = await db.query(
        `SELECT UserID FROM user WHERE UserID = ? AND role = 'Player'`,
        [playerId]
    );
    if (!playerRows.length) {
        const error = new Error('Player not found');
        error.statusCode = 404;
        throw error;
    }

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const [transferRows] = await connection.query(
            'SELECT TransferID FROM transfer WHERE playerId = ?',
            [playerId]
        );
        const [interestRows] = await connection.query(
            'SELECT InterestID FROM playerteaminterests WHERE PlayerID = ?',
            [playerId]
        );

        await connection.query(
            `DELETE FROM task WHERE playerId = ? AND entityType = 'transfer'`,
            [playerId]
        );
        await connection.query(
            `DELETE FROM notification WHERE playerId = ? AND type IN
             ('TRANSFER_REQUEST','TRANSFER_APPROVED','TRANSFER_REJECTED','CLEARANCE_UPLOADED','PLAYER_INTEREST')`,
            [playerId]
        );
        await connection.query('DELETE FROM transfer WHERE playerId = ?', [playerId]);
        await connection.query('DELETE FROM playerteaminterests WHERE PlayerID = ?', [playerId]);

        await connection.commit();

        return {
            transfersDeleted: transferRows.length,
            interestsDeleted: interestRows.length,
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

//export all functions
module.exports = {getActivityLog, updateUserRole,updateUserStatus,getAllUsers,getTransferActivity,getPendingRegistrations, updateRegistrationStatus, getReportMetrics, getRegistrationById, getPlatformActivity, clearPlayerTransferHistory };


