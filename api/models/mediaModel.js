const db = require("../config/db");


//use a transaction to treat operations as one unit
async function createMedia(media, connection = db) {

    const sql = `
        INSERT INTO media         (
            MatchID,
            UploadedByCoach,
            Title,
            Description,
            MediaType,
            FilePath,
            UploadStatus
        )

        VALUES (?, ?, ?, ?, ?, ?, 'Pending')
    `;

    const [result] = await connection.execute(sql, [

        media.matchId,

        media.uploadedByCoach,

        media.title,

        media.description,

        media.mediaType,

        media.filePath

    ]);

    return result.insertId;

}

async function linkMediaToPlayer(

    mediaId,

    playerId,

    connection = db

) {

    const sql = `
        INSERT INTO mediaplayer         (
            MediaID,
            PlayerID
        )

        VALUES (?, ?)
    `;

    await connection.execute(sql, [

        mediaId,

        playerId

    ]);

}

async function getMatchPlayers(matchId) {

    const sql = `
        SELECT PlayerID
        FROM matchplayerperformance        
        WHERE MatchID = ?
    `;
    const [rows] = await db.execute(sql,[matchId]);
    return rows;
}

async function getPendingMedia() {
    const sql = `
        SELECT
            m.MediaID,
            m.MatchID,
            m.UploadedByCoach,
            m.Title,
            m.Description,
            m.MediaType,
            m.UploadStatus,
            m.FilePath,
            m.UploadedAt,
            m.ApprovedAt,
            m.RejectionReason,
            CONCAT(u.firstName, ' ', u.lastName) AS uploadedByCoachName,
            COALESCE(
                (
                    SELECT JSON_ARRAYAGG(
                        JSON_OBJECT(
                            'PlayerID', p.PlayerID,
                            'firstName', pu.firstName,
                            'lastName', pu.lastName
                        )
                    )
                    FROM mediaplayer mp
                    JOIN player p ON mp.PlayerID = p.PlayerID
                    JOIN user pu ON p.PlayerID = pu.UserID
                    WHERE mp.MediaID = m.MediaID
                ),
                JSON_ARRAY()
            ) AS players
        FROM media m
        LEFT JOIN user u ON m.UploadedByCoach = u.UserID
        WHERE m.UploadStatus = 'Pending'
        ORDER BY m.UploadedAt DESC
    `;
    const [rows] = await db.execute(sql);
    return rows;
}

async function approveMedia(mediaId) {

    const sql = `
        UPDATE media         SET
            UploadStatus='Approved',
            ApprovedAt=NOW()
        WHERE MediaID=?
    `;
    await db.execute(sql,[mediaId]);
}

async function rejectMedia(mediaId, reason) {

    const sql = `

        UPDATE media 
        SET

            UploadStatus='Rejected',

            RejectionReason=?

        WHERE MediaID=?

    `;

    await db.execute(sql,[

        reason,

        mediaId

    ]);

}

async function getPlayerMedia(playerId, userId, role) {
    let sql = `
        SELECT
            m.MediaID AS id,
            m.Title AS title,
            m.Description AS description,
            m.UploadStatus AS status,
            m.FilePath AS filePath,
            m.UploadedAt AS uploadedAt,
            m.UploadedByCoach AS uploadedByCoach,
            m.MediaType AS mediaType   
        FROM mediaplayer mp
        INNER JOIN media m ON mp.MediaID = m.MediaID
        WHERE mp.PlayerID = ?
    `;
    const params = [playerId];

    // Apply status filter based on role
    if (role === 'Admin') {
        // Admin sees everything (no extra condition)
    } else if (role === 'Coach') {
        // Coach sees approved videos + their own uploads
        sql += ` AND (m.UploadStatus = 'Approved' OR m.UploadedByCoach = ?)`;
        params.push(userId);
    } else {
        // Player, Recruiter – only approved videos
        sql += ` AND m.UploadStatus = 'Approved'`;
    }

    sql += ` ORDER BY m.UploadedAt DESC`;
    const [rows] = await db.execute(sql, params);
    return rows;
}

async function getCoachMedia(coachId){

    const sql=`

        SELECT *

        FROM media 
        WHERE UploadedByCoach=?

        ORDER BY UploadedAt DESC

    `;

    const [rows]=await db.execute(sql,[coachId]);

    return rows;

}

async function deleteMedia(mediaId){

    const sql=`
        DELETE FROM media 
        WHERE MediaID=?
    `;

    await db.execute(sql,[mediaId]);

}

async function getMatchMedia(matchId, userId, role) {
    let sql = `
        SELECT 
            m.MediaID AS id,
            m.Title AS title,
            m.Description AS description,
            m.FilePath AS filePath,
            m.UploadStatus AS status,
            m.UploadedAt AS uploadedAt,
            CONCAT(u.firstName, ' ', u.lastName) AS uploadedByName,
            m.UploadedByCoach AS uploadedByCoach
        FROM media m
        LEFT JOIN user u ON m.UploadedByCoach = u.UserID
        WHERE m.MatchID = ?
    `;
    const params = [matchId];

    if (role === 'Admin') {
        // Admin sees everything (no extra condition)
    } else if (role === 'Coach') {
        // Coach sees approved videos + their own uploads
        sql += ` AND (m.UploadStatus = 'Approved' OR m.UploadedByCoach = ?)`;
        params.push(userId);
    } else {
        // Player, Recruiter – only approved videos
        sql += ` AND m.UploadStatus = 'Approved'`;
    }

    sql += ` ORDER BY m.UploadedAt DESC`;
    const [rows] = await db.execute(sql, params);
    return rows;
}

module.exports = {

    createMedia,

    linkMediaToPlayer,

    getMatchPlayers,

    getPendingMedia,

    approveMedia,

    rejectMedia,

    getPlayerMedia,

    getCoachMedia,

    deleteMedia,
  
    getMatchMedia   

};


