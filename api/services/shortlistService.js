const shortlistModel = require("../models/shortlistModel");

async function addToShortlist(recruiterId, playerId, notes) {
    return await shortlistModel.addToShortlist(recruiterId, playerId, notes);
}

async function removeFromShortlist(recruiterId, playerId) {
    return await shortlistModel.removeFromShortlist(recruiterId, playerId);
}

async function getShortlist(recruiterId, limit, offset) {
    return await shortlistModel.getShortlist(recruiterId, limit, offset);
}

async function isShortlisted(recruiterId, playerId) {
    return await shortlistModel.isShortlisted(recruiterId, playerId);
}

module.exports = { addToShortlist, removeFromShortlist, getShortlist, isShortlisted };


