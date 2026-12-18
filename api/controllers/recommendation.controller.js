const recommendationService = require("../services/recommendationService");
const recruiterModel = require("../models/recruiterModel");

async function getRecommendations(req, res) {
  try {
    const recruiterId = req.user.userId;
    const limit = parseInt(req.query.limit, 10) || 10;
    const offset = parseInt(req.query.offset, 10) || 0;

    // Get recruiter's preferences
    const profile = await recruiterModel.getRecruiterProfile(recruiterId);
    const preferences = profile || {};

    const filters = {
      position: req.query.position || "",
      ageMin: req.query.ageMin || "",
      ageMax: req.query.ageMax || "",
      ratingMin: req.query.ratingMin || "",
      status: req.query.status || "",
      region: req.query.region || "",
      preferredFoot: req.query.preferredFoot || "",
      query: req.query.query || "",
    };

    const recommendations = await recommendationService.getRecommendations(
      recruiterId,
      preferences,
      limit,
      offset,
      filters,
    );
    console.log(" Sending recommendations:", JSON.stringify(recommendations).slice(0, 500) + "...");
    res.status(200).json({
      success: true,
      count: recommendations.length,
      recommendations: recommendations,
    });
  } catch (error) {
    console.error("Recommendation error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}

module.exports = { getRecommendations };



