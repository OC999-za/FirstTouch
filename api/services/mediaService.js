const db = require("../config/db");
const mediaModel = require("../models/mediaModel");

//Upload Player highlight reel
async function uploadHighlight(mediaData) {
  const mediaId = await mediaModel.createMedia({
    matchId: null,
    uploadedByCoach: mediaData.coachId,
    title: mediaData.title,
    description: mediaData.description,
    mediaType: "Highlight",
    filePath: mediaData.filePath,
  });
  await mediaModel.linkMediaToPlayer(mediaId, mediaData.playerId);
  //return uploaded highlight reel
  return mediaId;
}

//Match video
async function uploadMatch(mediaData) {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const mediaId = await mediaModel.createMedia(
      {
        matchId: mediaData.matchId,
        uploadedByCoach: mediaData.coachId,
        title: mediaData.title,
        description: mediaData.description,
        mediaType: "Match",
        filePath: mediaData.filePath,
      },
      connection,
    );
    const players = await mediaModel.getMatchPlayers(mediaData.matchId);
    for (const player of players) {
      await mediaModel.linkMediaToPlayer(mediaId, player.PlayerID, connection);
    }
    await connection.commit();
    return mediaId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function getPendingMedia() {
  return await mediaModel.getPendingMedia();
}

//approve
async function approveMedia(mediaId) {
  await mediaModel.approveMedia(mediaId);
}

//reject
async function rejectMedia(mediaId, reason) {
  await mediaModel.rejectMedia(mediaId, reason);
}

//get player media
async function getPlayerMedia(playerId, userId, role) {
    return await mediaModel.getPlayerMedia(playerId, userId, role);
}

//coach uploads
async function getCoachMedia(coachId) {
  return await mediaModel.getCoachMedia(coachId);
}

//delete upload
async function deleteMedia(mediaId) {
  await mediaModel.deleteMedia(mediaId);
}

//Update any field in the video uploaded and approved
async function updateMedia(mediaId, title, description) {
  const sql = `
        UPDATE media
        SET
            Title = ?,
            Description = ?
        WHERE MediaID = ?;
    `;
  await db.execute(sql, [title, description, mediaId]);
}

//Match media service
async function getMatchMedia(matchId,userId,role) {
      return await mediaModel.getMatchMedia(matchId, userId, role);
}

//exports
module.exports = {
  getMatchMedia,
  uploadHighlight,
  uploadMatch,
  getPendingMedia,
  approveMedia,
  rejectMedia,
  getPlayerMedia,
  getCoachMedia,
  deleteMedia,
  updateMedia,
};

/*module.exports={getMatchMedia,uploadHighlight,uploadMatch,getPendingMedia,approveMedia, rejectMedia,getPlayerMedia, getCoachMedia, deleteMedia,updateMedia
};*/
