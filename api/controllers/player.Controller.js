const db = require("../config/db");

const playerService = require("../services/playerService");
const coachService = require("../services/coachService");
const shortlistModel = require("../models/shortlistModel");
const teamRecommendationService = require("../services/teamRecommendationService");
const matchService = require("../services/matchService");
const { rateScore } = require("../utils/developmentCalculator");
const { getStrengthThresholds, computeStrengths } = require("../utils/strengthsCalculator");

async function getDashboard(req, res)  {
    try {
        const dashboard = await playerService.getDashboard(req.user.userId);

        res.json(dashboard);
    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Failed to load dashboard."
        });
    }
};

async function getTopPlayers(req, res) {
  try {
    const limit = parseInt(req.query.limit, 10) || 10;
    const finalLimit = Math.min(limit, 100);

    const userId = req.user.userId;
    const role = req.user.role;

    let teamId = null;

    if (role === "Coach") {
      teamId = await coachService.getTeamIdByCoachId(userId);
      if (!teamId) {
        return res
          .status(404)
          .json({ message: "Coach does not have an assigned team" });
      }
    } else if (role === "Admin" || role === "Recruiter") {
    } else {
      return res.status(403).json({ message: "Insufficient permissions" });
    }

    const players = await playerService.getTopPlayers(finalLimit, teamId);
    res.status(200).json(players);
  } catch (error) {
    console.error("Error fetching top players:", error);
    res.status(500).json({ message: "Internal server error" });
  }
}

async function getRankingPlayers(req, res) {
  try {
    const [players] = await db.query(
      `
      SELECT 
        p.PlayerID,
        COALESCE(avgStats.avgRating, 0) AS overallRating,
        p.primaryPosition AS position,
        u.firstName,
        u.lastName,
        t.teamName,
        t.region,
        TIMESTAMPDIFF(YEAR, u.dateOfBirth, CURDATE()) AS age
      FROM player p
      JOIN user u ON p.PlayerID = u.UserID
      LEFT JOIN team t ON p.TeamID = t.TeamID
      LEFT JOIN (
        SELECT PlayerID, ROUND(AVG(rating), 1) AS avgRating
        FROM matchplayerperformance
        GROUP BY PlayerID
      ) avgStats ON p.PlayerID = avgStats.PlayerID
      WHERE u.isActive = TRUE
      ORDER BY overallRating DESC
      `
    );
    
    res.status(200).json({
      success: true,
      players: players || [],
    });
  } catch (error) {
    console.error("Get ranking players error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}

async function searchPlayers(req, res) {
  try {
    const role = req.user.role;
    if (role !== "Recruiter" && role !== "Admin") {
      return res.status(403).json({
        message: "Access denied. Only recruiters can search all players.",
      });
    }

    const filters = {
      query: req.query.query || "",
      position: req.query.position || "",
      minRating: req.query.minRating || null,
      teamName: req.query.teamName || "",
    };

    const limit = parseInt(req.query.limit, 10) || 20;
    const finalLimit = Math.min(limit, 100);
    const offset = parseInt(req.query.offset, 10) || 0;
    const totalCount = await playerService.countSearchPlayers(filters);
    const players = await playerService.searchPlayers(
      filters,
      finalLimit,
      offset,
    );

    const recruiterId = req.user.userId;
    const shortlistedIds =
      await shortlistModel.getShortlistedPlayerIds(recruiterId);

    const playersWithStatus = players.map((player) => ({
      ...player,
      status: shortlistedIds.includes(player.PlayerID)
        ? "Shortlisted"
        : "Available",
    }));

    res.status(200).json({
      success: true,
      count: totalCount,

      filters: filters,
      players: playersWithStatus,
      pagination: {
        limit: finalLimit,
        offset: offset,
      },
    });
  } catch (error) {
    console.error("Player search error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

async function getAvailablePlayers(req, res) {
  try {
    const limit = parseInt(req.query.limit, 10) || 10;
    const finalLimit = Math.min(limit, 500);

    let teamId = null;

    const players = await playerService.getAvailablePlayers(finalLimit, teamId);
    res.status(200).json(players);
  } catch (error) {
    console.error("Error fetching available players:", error);
    res.status(500).json({ message: "Internal server error" });
  }
}

const registerPlayer = async (req, res) => {
  try {
    if (req.user.role !== "Coach") {
      return res.status(403).json({
        success: false,
        message: "Only coaches can register players.",
      });
    }

  const result = await playerService.registerPlayer(
      req.body,
      req.user.userId,
      req.files?.playerImage?.[0],
      req.files?.popiaComplianceFormURL?.[0],
  );

    res.status(201).json(result);

    // Get player details
    const player = await playerService.getPlayerById(playerId);

    // Get recommendation score (if available)
    const recommendationScore = player.recommendationScore || 0;

    // Determine full status
    const status = await playerService.getPlayerFullStatus(
      player,
      recruiterId,
      recommendationScore,
    );

    res.status(200).json({
      success: true,
      playerId,
      status,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

async function getPlayerStats(req, res) {
  try {
    const playerId = req.params.id;
    const [rows] = await db.query(
      `SELECT 
        COUNT(*) AS matches,
        SUM(goals) AS goals,
        SUM(assists) AS assists,
        ROUND(AVG(rating), 1) AS averageRating
      FROM matchplayerperformance
      WHERE PlayerID = ?`,
      [playerId]
    );
    const stats = rows[0] || { matches: 0, goals: 0, assists: 0, averageRating: 0 };
    res.json({ success: true, stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getAllPlayers(req, res) {
  try {
    const coachId = req.user.userId;
    const teamId = await coachService.getTeamIdByCoachId(coachId);
    if (!teamId) {
      return res.status(404).json({ message: "Coach has no team" });
    }

    const players = await playerModel.getPlayersByTeam(teamId);
    res.json(players);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

async function getSquad(req, res) {
  try {
    const coachId = req.user.userId;
    console.log("in the playerController file");
    const teamId = await coachService.getTeamIdByCoachId(coachId);
    if (!teamId) {
      return res.status(404).json({
        success: false,
        message: "Coach does not have an assigned team.",
      });
    }
    console.log("Let's fetch players");

    const players = await playerService.getSquad(teamId);
    console.log("We fetched them?");
    res.status(200).json(players);
  } catch (error) {
    console.error("Get squad error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

async function getPlayerProfile(req, res) {
    try {
        const playerId = req.params.id;
        console.log(" Fetching player profile for ID:", playerId);

    const player = await playerService.getPlayerProfile(playerId);

         console.log(" Player from service:", player);

        if (!player) {
            return res.status(404).json({
                success: false,
                message: "Player not found."
            });
        }

        res.status(200).json(player);

    } catch (error) {
        console.error("Get player profile error:", error);

        res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
  }



async function checkAvailability(req, res) {
  try {
    const playerId = parseInt(req.params.id, 10);

    if (!playerId || isNaN(playerId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid player ID",
      });
    }

    // Get player details
    const [player] = await db.query(
      `
            SELECT 
                p.PlayerID,
                p.availabilityStatus,
                p.region,
                u.firstName,
                u.lastName
            FROM player p
            JOIN user u ON p.PlayerID = u.UserID
            WHERE p.PlayerID = ?
            `,
      [playerId],
    );

    if (!player) {
      return res.status(404).json({
        success: false,
        message: "Player not found",
      });
    }

    // Check availability
    const availability = await playerService.getPlayerAvailability(player);
    const transferWindowOpen = await playerService.isTransferWindowOpen(
      player.region || "All",
    );

    res.status(200).json({
      success: true,
      playerId: player.PlayerID,
      name: `${player.firstName} ${player.lastName}`,
      availabilityStatus: player.availabilityStatus,
      region: player.region || "Not specified",
      availability: availability,
      transferWindowOpen: transferWindowOpen,
      message:
        availability === "Available"
          ? "Player is available for recruitment"
          : `Player is ${availability.toLowerCase()}`,
    });
  } catch (error) {
    console.error("Check availability error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}

async function updateAvailability(req, res) {
  try {
    const playerId = parseInt(req.params.id, 10);
    const { availabilityStatus } = req.body;

    if (!playerId || isNaN(playerId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid player ID",
      });
    }

    if (!availabilityStatus) {
      return res.status(400).json({
        success: false,
        message: "Availability status is required",
      });
    }

    const player = await playerService.updatePlayerAvailability(
      playerId,
      availabilityStatus,
    );

    res.status(200).json({
      success: true,
      message: "Player availability updated successfully",
      player,
    });
  } catch (error) {
    console.error("Update availability error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}


async function getDashboardStats(req, res) {
  try {
    const playerId = req.user.userId;

  
    const [player] = await db.query(
      `
      SELECT
        p.PlayerID,
        p.primaryPosition,
        p.playerImageURL,
        u.firstName,
        u.lastName
      FROM player p
      JOIN user u ON p.PlayerID = u.UserID
      WHERE p.PlayerID = ?
      `,
      [playerId],
    );


    const [matchStats] = await db.query(
      `
      SELECT 
        COUNT(*) AS matchesPlayed,
        SUM(goals) AS totalGoals,
        SUM(assists) AS totalAssists,
        ROUND(AVG(rating), 1) AS averageRating,
        SUM(minutesPlayed) AS totalMinutes
      FROM matchplayerperformance
      WHERE PlayerID = ?
      `,
      [playerId],
    );

    const stats = matchStats[0] || {};

    
    let trainingCompletion = 0;
    try {
      const [trainingStats] = await db.query(
        `
        SELECT 
          COUNT(*) AS totalTrainings,
          SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completedTrainings
        FROM playertrainingsession
        WHERE PlayerID = ?
          AND createdAt >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
        `,
        [playerId],
      );
      const ts = trainingStats[0] || {};
      const totalTrainings = parseInt(ts?.totalTrainings) || 0;
      const completedTrainings = parseInt(ts?.completedTrainings) || 0;
      trainingCompletion = totalTrainings > 0
        ? Math.round((completedTrainings / totalTrainings) * 100)
        : 0;
    } catch (err) {
      console.log("Training stats query failed:", err.message);
      trainingCompletion = 0;
    }

    
    const [recentfeedback] = await db.query(
      `
      SELECT 
        f.feedbackText,
        f.createdAt,
        CONCAT(u.firstName, ' ', u.lastName) AS coachName
      FROM feedback f
      JOIN user u ON f.CoachID = u.UserID
      WHERE f.PlayerID = ?
      ORDER BY f.createdAt DESC
      LIMIT 5
      `,
      [playerId],
    );

   
    const [upcomingSchedule] = await db.query(
      `
      SELECT 
        m.matchDate,
        m.opponentName,
        m.venue,
        m.competition
      FROM \`match\` m
      JOIN player p ON p.TeamID = m.TeamID
      WHERE p.PlayerID = ?
        AND m.matchDate >= CURDATE()
      ORDER BY m.matchDate ASC
      LIMIT 5
      `,
      [playerId],
    );


    const [trainings] = await db.query(
      `
      SELECT 
        ptr.recommendation,
        ptr.PriorityLevel,
        ptr.focusArea,
        td.drillName,
        td.duration,
        td.difficultyLevel
      FROM playertrainingrecommendation ptr
      JOIN trainingdrill td ON ptr.trainingdrillID = td.DrillID
      WHERE ptr.PlayerID = ?
      ORDER BY 
        FIELD(ptr.PriorityLevel, 'Critical', 'High', 'Medium', 'Low'),
        ptr.createdAt DESC
      LIMIT 5
      `,
      [playerId],
    );

  
    const matchesPlayed = parseInt(stats?.matchesPlayed) || 0;
    const goals = parseInt(stats?.totalGoals) || 0;
    const assists = parseInt(stats?.totalAssists) || 0;
    const avgRating = parseFloat(stats?.averageRating) || 0;  
    const totalMinutes = parseInt(stats?.totalMinutes) || 0;

   
    const playerData = player[0] || {};

    res.status(200).json({
      success: true,
      data: {
        player: {
          id: playerData?.PlayerID,
          firstName: playerData?.firstName,
          lastName: playerData?.lastName,
          position: playerData?.primaryPosition,
          overallRating: avgRating,
          playerImageURL: playerData?.playerImageURL || null,
        },
        stats: {
          matchesPlayed,
          goals,
          assists,
          averageRating: avgRating,
          totalMinutes,
          trainingCompletion,
        },
        recentFeedback: recentfeedback || [],
        upcomingSchedule: upcomingSchedule || [],
        trainingRecommendations: trainings || [],
      },
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}

async function getTrainingRecommendations(req, res) {
  try {
    const playerId = req.user.userId;
    
    const [trainings] = await db.query(
      `
      SELECT 
        ptr.RecommendationID,
        ptr.recommendation,
        ptr.PriorityLevel,
        ptr.focusArea,
        td.DrillID,
        td.drillName,
        td.drillDescription,
        td.difficultyLevel,
        td.duration,
        td.equipmentNeeded,
        td.drillCategory
      FROM playertrainingrecommendation ptr
      JOIN trainingdrill td ON ptr.trainingdrillID = td.DrillID
      WHERE ptr.PlayerID = ?
      ORDER BY 
        FIELD(ptr.PriorityLevel, 'Critical', 'High', 'Medium', 'Low'),
        ptr.createdAt DESC
      `,
      [playerId]
    );
    
    res.status(200).json({
      success: true,
      data: trainings || [],
    });
  } catch (error) {
    console.error("Training recommendations error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}

async function getTrainingSessions(req, res) {
  try {
    const playerId = req.user.userId;
    
    const [sessions] = await db.query(
      `
      SELECT 
        pts.SessionID,
        pts.status,
        pts.assignedDate,
        pts.dueDate,
        pts.completedAt,
        pts.notes,
        td.DrillID,
        td.drillName,
        td.drillDescription,
        td.difficultyLevel,
        td.duration,
        td.equipmentNeeded
      FROM playertrainingsession pts
      JOIN trainingdrill td ON pts.DrillID = td.DrillID
      WHERE pts.PlayerID = ?
      ORDER BY 
        FIELD(pts.status, 'Pending', 'In Progress', 'Completed'),
        pts.dueDate ASC
      `,
      [playerId]
    );
    
    res.status(200).json({
      success: true,
      data: sessions || [],
    });
  } catch (error) {
    console.error("Training sessions error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}

function num(value) {
  return Number(value) || 0;
}

function computePositionMetrics(stats, position) {
  const generalMetrics = {
    Rating: Math.min(Math.round(num(stats.rating) * 10), 99),
    Form: Math.min(Math.round(num(stats.formScore)), 99),
    Matches: Math.min(Math.round(num(stats.matchesPlayed) * 2 + 20), 99),
    Consistency:
      num(stats.matchesPlayed) >= 2
        ? Math.max(0, Math.min(99, Math.round(99 - num(stats.ratingStdDev) * 40)))
        : 50,
  };

  let positionMetrics = {};

  switch (position) {
    case 'ST':
    case 'LW':
    case 'RW':
      positionMetrics = {
        Shooting: Math.min(Math.round(num(stats.shotsOnTarget) * 10 + 45), 99),
        Finishing: Math.round(rateScore(stats.conversionRate, stats.totalShots, 0.59, 40)),
        Crossing: Math.round(rateScore(stats.crossingAccuracy, stats.totalCrosses, 0.59, 40)),
        Heading: Math.min(Math.round(num(stats.aerialDuelsWon) * 5 + 50), 99),
        Passing: Math.min(Math.round(num(stats.passAccuracy)), 99),
        Physical: Math.min(Math.round(num(stats.foulsWon) * 8 + 50), 99),
        Dribbling: Math.min(Math.round(num(stats.dribbles) * 5 + 50), 99),
        Vision: Math.min(Math.round(num(stats.keyPasses) * 8 + 50), 99),
      };
      break;

    case 'CM':
    case 'CAM':
    case 'CDM':
      positionMetrics = {
        Passing: Math.min(Math.round(num(stats.passAccuracy)), 99),
        Vision: Math.min(Math.round(num(stats.keyPasses) * 8 + 50), 99),
        WorkRate: Math.min(
          Math.round((num(stats.tackles) + num(stats.interceptions) + num(stats.blocks)) * 3 + 50),
          99,
        ),
        Tackling: Math.min(Math.round(num(stats.tackles) * 5 + 50), 99),
        Interceptions: Math.min(Math.round(num(stats.interceptions) * 5 + 50), 99),
        Shooting: Math.min(Math.round(num(stats.goals) * 10 + 40), 99),
        Physical: Math.min(Math.round(num(stats.aerialDuelsWon) * 4 + 50), 99),
        Dribbling: Math.min(Math.round(num(stats.dribbles) * 5 + 50), 99),
      };
      break;

    case 'LB':
    case 'RB':
    case 'CB':
    case 'LWB':
    case 'RWB':
      positionMetrics = {
        Tackling: Math.min(Math.round(num(stats.tackles) * 4 + 55), 99),
        Heading: Math.min(Math.round(num(stats.aerialDuelsWon) * 5 + 50), 99),
        Strength: Math.min(Math.round(num(stats.foulsWon) * 8 + 50), 99),
        Crossing: Math.round(rateScore(stats.crossingAccuracy, stats.totalCrosses, 0.59, 40)),
        Passing: Math.min(Math.round(num(stats.passAccuracy)), 99),
        Positioning: Math.min(Math.round(num(stats.interceptions) * 6 + 50), 99),
        Discipline: Math.max(
          0,
          Math.min(
            99,
            Math.round(
              95 - num(stats.fouls) * 5 - num(stats.yellowCards) * 10 - num(stats.redCards) * 30,
            ),
          ),
        ),
        Clearances: Math.min(Math.round(num(stats.clearances) * 5 + 50), 99),
        Blocks: Math.min(Math.round(num(stats.blocks) * 10 + 50), 99),
      };
      break;

    case 'GK':
      positionMetrics = {
        ShotStopping: Math.min(Math.round(num(stats.saves) * 8 + 50), 99),
        Reflexes: Math.min(Math.round(num(stats.penaltiesSaved) * 100 + 50), 99),
        Distribution: Math.min(Math.round(num(stats.passAccuracy)), 99),
        Communication: Math.min(Math.round(num(stats.claims) * 5 + 60), 99),
        Handling: Math.round(rateScore(stats.savePercentage, stats.totalShotsFaced, 0.59, 40)),
        Positioning: Math.max(0, Math.min(99, Math.round(90 - num(stats.goalsConceded) * 8))),
        Sweeping: Math.min(Math.round(num(stats.sweeperActions) * 10 + 50), 99),
        AerialAbility: Math.min(Math.round(num(stats.aerialDuelsWon) * 5 + 50), 99),
      };
      break;

    default:
      positionMetrics = {
        Goals: Math.min(Math.round(num(stats.goals) * 10 + 50), 99),
        Assists: Math.min(Math.round(num(stats.assists) * 10 + 50), 99),
        Passing: Math.min(Math.round(num(stats.passAccuracy)), 99),
        Dribbling: Math.min(Math.round(num(stats.dribbles) * 5 + 50), 99),
        Defending: Math.min(Math.round(num(stats.interceptions) * 5 + 50), 99),
        Physical: Math.min(Math.round(num(stats.tackles) * 3 + 50), 99),
      };
  }

  return { ...generalMetrics, ...positionMetrics };
}

async function getPerformanceMetrics(req, res) {
  try {
    const playerId = req.params.id || req.query.playerId || req.user.userId;

    const [playerRows] = await db.query(
      `SELECT primaryPosition FROM player WHERE PlayerID = ?`,
      [playerId]
    );
    const position = playerRows[0]?.primaryPosition || 'Unknown';

    const [metricsRows] = await db.query(
      `
      SELECT 
        COUNT(*) AS matchesPlayed,
        ROUND(AVG(goals), 1) AS goals,
        ROUND(AVG(assists), 1) AS assists,
        ROUND(AVG(rating), 1) AS rating,
        ROUND(AVG(shots), 1) AS shots,
        ROUND(AVG(shotsOnTarget), 1) AS shotsOnTarget,
        ROUND(AVG(passes), 1) AS passes,
        ROUND(AVG(passAccuracy), 1) AS passAccuracy,
        ROUND(AVG(dribblesCompleted), 1) AS dribbles,
        ROUND(AVG(interceptions), 1) AS interceptions,
        ROUND(AVG(saves), 1) AS saves,
        ROUND(AVG(tackles), 1) AS tackles,
        ROUND(AVG(aerialDuelsWon), 1) AS aerialDuelsWon,
        ROUND(AVG(keyPasses), 1) AS keyPasses,
        ROUND(AVG(clearances), 1) AS clearances,
        ROUND(AVG(blocks), 1) AS blocks,
        ROUND(AVG(goalsConceded), 1) AS goalsConceded,
        ROUND(AVG(cleanSheets), 1) AS cleanSheets,
        ROUND(AVG(claims), 1) AS claims,
        ROUND(AVG(fouls), 1) AS fouls,
        ROUND(AVG(yellowCards), 1) AS yellowCards,
        ROUND(AVG(redCards), 1) AS redCards,
        ROUND(AVG(offsides), 1) AS offsides,
        ROUND(AVG(crosses), 1) AS crosses,
        ROUND(AVG(crossesCompleted), 1) AS crossesCompleted,
        ROUND(AVG(foulsWon), 1) AS foulsWon,
        ROUND(AVG(penaltiesSaved), 2) AS penaltiesSaved,
        ROUND(AVG(sweeperActions), 1) AS sweeperActions,
        -- Rate stats computed across all matches rather than averaging per-match ratios,
        -- so a handful of zero-attempt matches don't skew the result
        ROUND(SUM(goals) / NULLIF(SUM(shots), 0) * 100, 1) AS conversionRate,
        SUM(shots) AS totalShots,
        ROUND(SUM(crossesCompleted) / NULLIF(SUM(crosses), 0) * 100, 1) AS crossingAccuracy,
        SUM(crosses) AS totalCrosses,
        ROUND(SUM(saves) / NULLIF(SUM(saves) + SUM(goalsConceded), 0) * 100, 1) AS savePercentage,
        (SUM(saves) + SUM(goalsConceded)) AS totalShotsFaced,
        -- Spread of match ratings, used to measure consistency (not the average itself)
        ROUND(STDDEV(rating), 2) AS ratingStdDev,
        -- Recent form (last 5 matches, scaled to 0–100)
        LEAST(
          COALESCE((
            SELECT ROUND(AVG(sub.rating) * 10, 1)
            FROM (
              SELECT mp.rating
              FROM matchplayerperformance mp
              WHERE mp.PlayerID = ?
              ORDER BY mp.createdAt DESC
              LIMIT 5
            ) AS sub
          ), 0), 100
        ) AS formScore
      FROM matchplayerperformance
      WHERE PlayerID = ?
      `,
      [playerId, playerId]
    );

    const rawStats = metricsRows[0] || {};

  
    const computedMetrics = computePositionMetrics(rawStats, position);

    
    res.status(200).json({
      success: true,
      data: {
        metrics: computedMetrics,
        rawStats: {
          matchesPlayed: rawStats.matchesPlayed || 0,
          goals: rawStats.goals || 0,
          assists: rawStats.assists || 0,
          rating: rawStats.rating || 0,
          shots: rawStats.shots || 0,
          shotsOnTarget: rawStats.shotsOnTarget || 0,
          passes: rawStats.passes || 0,
          passAccuracy: rawStats.passAccuracy || 0,
          dribbles: rawStats.dribbles || 0,
          interceptions: rawStats.interceptions || 0,
          saves: rawStats.saves || 0,
          tackles: rawStats.tackles || 0,
          aerialDuelsWon: rawStats.aerialDuelsWon || 0,
          keyPasses: rawStats.keyPasses || 0,
          clearances: rawStats.clearances || 0,
          blocks: rawStats.blocks || 0,
          goalsConceded: rawStats.goalsConceded || 0,
          cleanSheets: rawStats.cleanSheets || 0,
          claims: rawStats.claims || 0,
          fouls: rawStats.fouls || 0,
          yellowCards: rawStats.yellowCards || 0,
          redCards: rawStats.redCards || 0,
          offsides: rawStats.offsides || 0,
        },
        position: position,
        formScore: rawStats.formScore || 0,
      },
    });
  } catch (error) {
    console.error('Performance metrics error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error',
    });
  }
}

async function getPlayerStrengths(req, res) {
  try {
    const playerId = req.params.id || req.user.userId;

    //  Get player's position
    const [playerRows] = await db.query(
      `SELECT primaryPosition FROM player WHERE PlayerID = ?`,
      [playerId]
    );
    const position = playerRows[0]?.primaryPosition || 'Unknown';

    //  Get performance averages from matchplayerperformance
    const [statsRows] = await db.query(
      `
      SELECT 
        ROUND(AVG(goals), 1) AS goals,
        ROUND(AVG(shotsOnTarget), 1) AS shotsOnTarget,
        ROUND(AVG(passAccuracy), 1) AS passAccuracy,
        ROUND(AVG(dribblesCompleted), 1) AS dribbles,
        ROUND(AVG(interceptions), 1) AS interceptions,
        ROUND(AVG(tackles), 1) AS tackles,
        ROUND(AVG(aerialDuelsWon), 1) AS aerialDuelsWon,
        ROUND(AVG(keyPasses), 1) AS keyPasses,
        ROUND(AVG(saves), 1) AS saves,
        ROUND(AVG(cleanSheets), 1) AS cleanSheets,
        ROUND(AVG(claims), 1) AS claims,
        ROUND(AVG(rating), 1) AS rating
      FROM matchplayerperformance
      WHERE PlayerID = ?
      `,
      [playerId]
    );

    const stats = statsRows[0] || {};

    // Get position-specific thresholds
    const thresholds = getStrengthThresholds(position);
    
    //  Compute strengths
    const strengths = computeStrengths(stats, thresholds);

    res.status(200).json({
      success: true,
      data: {
        strengths: strengths,
        position: position,
        stats: stats, // raw stats for reference
      },
    });
  } catch (error) {
    console.error('Get strengths error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error',
    });
  }
}

async function updateTrainingStatus(req, res) {
  try {
    const sessionId = parseInt(req.params.id, 10);
    const { status } = req.body;
    const playerId = req.user.userId;
    
    const validStatuses = ['Pending', 'In Progress', 'Completed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
      });
    }
    
    await db.query(
      `
      UPDATE playertrainingsession 
      SET status = ?, completedAt = IF(? = 'Completed', NOW(), NULL)
      WHERE SessionID = ? AND PlayerID = ?
      `,
      [status, status, sessionId, playerId]
    );
    
    res.status(200).json({
      success: true,
      message: `Training session updated to ${status}`,
    });
  } catch (error) {
    console.error("Update training status error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}

async function updatePlayerProfile(req, res) {
  try {
    const playerId = parseInt(req.params.id, 10);
    const { 
      firstName, 
      lastName, 
      email, 
      phoneNumber,
      primaryPosition,
      overallRating,
      jerseyNumber,
      heightinCM,
      WeightinKg,
      preferredFoot,
      weakfootRating,
      playStyle,
      bio,
      nationality,
      TeamID
    } = req.body;

    if (!playerId || isNaN(playerId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid player ID",
      });
    }

    // Check if user is admin
    if (req.user.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: "Only admins can UPDATE player profiles",
      });
    }

    // Start a transaction
    await db.query('START TRANSACTION');

    try {
      // UPDATE user table
      await db.query(
        `
        UPDATE user 
        SET 
          firstName = COALESCE(?, firstName),
          lastName = COALESCE(?, lastName),
          email = COALESCE(?, email),
          phoneNumber = COALESCE(?, phoneNumber)
        WHERE UserID = ?
        `,
        [firstName, lastName, email, phoneNumber, playerId]
      );

      // UPDATE player table
      await db.query(
        `
        UPDATE player 
        SET 
          primaryPosition = COALESCE(?, primaryPosition),
          overallRating = COALESCE(?, overallRating),
          jerseyNumber = COALESCE(?, jerseyNumber),
          heightinCM = COALESCE(?, heightinCM),
          WeightinKg = COALESCE(?, WeightinKg),
          preferredFoot = COALESCE(?, preferredFoot),
          weakfootRating = COALESCE(?, weakfootRating),
          playStyle = COALESCE(?, playStyle),
          bio = COALESCE(?, bio),
          nationality = COALESCE(?, nationality),
          TeamID = COALESCE(?, TeamID)
        WHERE PlayerID = ?
        `,
        [
          primaryPosition, overallRating, jerseyNumber, 
          heightinCM, WeightinKg, preferredFoot, weakfootRating,
          playStyle, bio, nationality, TeamID, playerId
        ]
      );

      await db.query('COMMIT');

      // Fetch updated player data
      const [updatedPlayer] = await db.query(
        `
        SELECT 
          u.UserID,
          u.firstName,
          u.lastName,
          u.email,
          u.phoneNumber,
          p.PlayerID,
          p.primaryPosition,
          p.overallRating,
          p.jerseyNumber,
          p.heightinCM,
          p.WeightinKg,
          p.preferredFoot,
          p.weakfootRating,
          p.playStyle,
          p.bio,
          p.nationality,
          t.TeamID,
          t.teamName
        FROM player p
        JOIN user u ON p.PlayerID = u.UserID
        LEFT JOIN team t ON p.TeamID = t.TeamID
        WHERE p.PlayerID = ?
        `,
        [playerId]
      );

      res.status(200).json({
        success: true,
        message: "Player profile updated successfully",
        player: updatedPlayer[0],
      });

    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error("UPDATE player profile error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}


const getMyPlayer = async (req, res) => {
    try {
        const userId = req.user.userId;

        const player = await playerService.getPlayerByUserId(userId);

        if (!player) {
            return res.status(404).json({
                message: "Player not found."
            });
        }

        res.json(player);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to fetch player."
        });
    }
};

async function getTeamRecommendations(req, res) {
  try {
    const playerId = req.user.userId; 
    const recommendations = await teamRecommendationService.getTeamRecommendations(playerId);
    console.log("data: " + recommendations);
    res.json({
      success: true,
      data: recommendations
    });
  } catch (error) {
    console.error('Team recommendations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch team recommendations'
    });
  }
}

async function expressInterest(req, res) {
  try {
    const playerId = req.user.userId; 
    const { teamId, message } = req.body;

    if (!teamId) {
      return res.status(400).json({
        success: false,
        message: 'Team ID is required'
      });
    }

    const [player] = await db.query(
      'SELECT PlayerID, TeamID FROM player WHERE PlayerID = ?',
      [playerId]
    );
    if (!player.length) {
      return res.status(404).json({
        success: false,
        message: 'Player not found'
      });
    }

    const [user] = await db.query(
  'SELECT firstName, lastName FROM user WHERE UserID = ?',
  [playerId]
);
const playerName = user.length 
  ? `${user[0].firstName} ${user[0].lastName}`.trim() 
  : 'A player';

    // Check if team exists and get coach
    const [team] = await db.query(
      'SELECT TeamID, CoachID, recruiterID, teamName FROM team WHERE TeamID = ?',
      [teamId]
    );
    if (!team.length) {
      return res.status(404).json({
        success: false,
        message: 'Team not found'
      });
    }

    // Prevent expressing interest in own team
    if (player[0].TeamID === teamId) {
      return res.status(400).json({
        success: false,
        message: 'You are already a member of this team'
      });
    }

    // Check if interest already exists (pending)
    const [existing] = await db.query(
      'SELECT InterestID FROM playerteaminterests WHERE PlayerID = ? AND TeamID = ? AND InterestStatus = "pending"',
      [playerId, teamId]
    );
    if (existing.length) {
      return res.status(400).json({
        success: false,
        message: 'You have already expressed interest in this team'
      });
    }

    // Insert interest record
    await db.query(
      'INSERT INTO playerteaminterests (PlayerID, TeamID, Message) VALUES (?, ?, ?)',
      [playerId, teamId, message || null]
    );

    const recruiterId = team[0].recruiterID;
    const notifyUserId = recruiterId;

   // const playerName = `${req.user.firstName} ${req.user.lastName}`;
    const teamName = team[0].teamName;

    // 1. Insert notification
    await db.query(
      `INSERT INTO notification 
       (UserID, type, title, message, relatedId, playerId, isRead)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        notifyUserId,
        'PLAYER_INTEREST',
        'New Player Interest',
        `${playerName} has expressed interest in joining your team (${teamName}).`,
        null, 
        playerId,
        0
      ]
    );

 
    const fullMessage = message 
      ? `I am interested in joining your team (${teamName}). Note: ${message}`
      : `I am interested in joining your team (${teamName}).`;

    await db.query(
      `INSERT INTO message 
       (SenderID, ReceiverID, subject, message, isRead)
       VALUES (?, ?, ?, ?, ?)`,
      [
        playerId,
        notifyUserId,
        `Interest in ${teamName}`,
        fullMessage,
        0
      ]
    );

    res.status(200).json({
      success: true,
      message: 'Interest expressed successfully. The coach has been notified.'
    });
  } catch (error) {
    console.error('Express interest error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to express interest'
    });
  }
}

async function getPlayerMatches(req, res) {
    try {
        const playerId = req.user.userId; 
        const matches = await matchService.getMatchesForPlayer(playerId);

        res.status(200).json({
            success: true,
            matches: matches,
        });
    } catch (error) {
        console.error("Error fetching player matches:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to fetch matches",
        });
    }
}
//
async function getPerformanceConsistency(req, res) {
    try {
        const playerId = req.user.userId; // or from params if admin viewing
        const stats = await playerService.getPerformanceConsistency(playerId);
        res.status(200).json({ success: true, data: stats });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Failed to fetch performance consistency." });
    }
}

const playerModel = require('../models/playerModel');

// GET /players/:playerId/notes
async function getPlayerNotes(req, res) {
  try {
    const playerId = req.params.playerId;
    const userId = req.user.userId; // From auth middleware

    const note = await playerModel.getPlayerNote(playerId, userId);

    res.json({
      success: true,
      note: note
    });
  } catch (error) {
    console.error('Error fetching player notes:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notes'
    });
  }
}

async function savePlayerNotes(req, res) {
  try {
    const playerId = req.params.playerId;
    const userId = req.user.userId;
    const { note } = req.body;

    if (!note && note !== '') {
      return res.status(400).json({
        success: false,
        message: 'Note is required'
      });
    }

    await playerModel.savePlayerNote(playerId, userId, note);

    res.json({
      success: true,
      message: 'Note saved successfully'
    });
  } catch (error) {
    console.error('Error saving player notes:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to save note'
    });
  }
}



module.exports = {
  getSquad,
  getTopPlayers,
  searchPlayers,
  getAvailablePlayers,
  getAllPlayers,
  registerPlayer,
  checkAvailability,
  updateAvailability,
  getDashboardStats,
  getPlayerProfile,
  getTrainingRecommendations,
  updateTrainingStatus,
  getTrainingSessions,
  getPlayerStrengths,
  getPerformanceMetrics,
  getRankingPlayers,
  updatePlayerProfile,
  getDashboard,
  getPlayerStats,
  getMyPlayer,
  getTeamRecommendations,
  expressInterest,
  getPlayerMatches,
  getPerformanceConsistency,
  getPlayerNotes, savePlayerNotes,
};




