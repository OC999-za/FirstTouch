const trainingService = require("../services/trainingService");
const trainingModel = require("../models/trainingModel");
const coachService = require("../services/coachService");
const db = require("../config/db");

async function getAllDrills(req, res) {
  try {
    const [rows] = await db.query(
      `SELECT 
         DrillID AS id,
         drillName,
         drillCategory,
         targetSkill,
         drillDescription AS description,
         difficultyLevel,
         targetPosition,
         duration,
         equipmentNeeded,
         coachingTips
       FROM trainingdrill
       ORDER BY drillName`
    );

    res.status(200).json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error('Get all drills error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch drills',
    });
  }
}

async function getTeamRoster(req, res) {
  console.log("Hit training api");
  try {
    const coachId = req.user.userId; // from auth middleware

    // First, get the coach's team ID
    const [team] = await db.query(
      `SELECT TeamID FROM team WHERE CoachID = ?`,
      [coachId]
    );

    if (!team.length) {
      return res.status(404).json({
        success: false,
        message: 'No team found for this coach',
      });
    }

    const teamId = team[0].TeamID;

    // Fetch players for that team with dynamic rating
    const [players] = await db.query(
      `
      SELECT 
        p.PlayerID AS id,
        CONCAT(u.firstName, ' ', u.lastName) AS name,
        p.primaryPosition AS position,
        p.jerseyNumber,
        COALESCE(ROUND(AVG(mp.rating), 1), 0) AS overallRating
      FROM player p
      JOIN user u ON p.PlayerID = u.UserID
      LEFT JOIN matchplayerperformance mp ON p.PlayerID = mp.PlayerID
      WHERE p.TeamID = ?
      GROUP BY p.PlayerID, u.firstName, u.lastName, p.primaryPosition, p.jerseyNumber
      ORDER BY p.jerseyNumber ASC
      `,
      [teamId]
    );

    console.log(players);
    res.status(200).json({
      success: true,
      data: players,
    });
  } catch (error) {
    console.error('Get team roster error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch team roster',
    });
  }
}

async function getPlayerSessions(req, res) {
    try {
        const { playerId } = req.query;
        if (!playerId) {
            return res.status(400).json({
                success: false,
                message: "playerId is required"
            });
        }

        // Fetch sessions from model
        const rows = await trainingModel.getPlayerSessionsWithDetails(playerId);

        // Transform to match frontend expected shape
        const data = rows.map(row => ({
            id: row.id,
            playerId: row.playerId,
            sessionId: row.sessionId,
            status: row.status,
            coachNotes: row.coachNotes,
            session: {
                id: row.sessionId,
                title: row.sessionTitle,
                date: row.sessionDate,
                location: row.location,
                duration: row.duration,
            }
        }));

        res.json({ success: true, data });
    } catch (error) {
        console.error("❌ Error in getPlayerSessions:", error); // <-- ADD THIS
        console.error("❌ Stack:", error.stack); // <-- ADD THIS
        res.status(500).json({
            success: false,
            message: error.message // <-- send actual message
        });
    }
}

async function createSession(req, res) {
  try {
    const coachId = req.user.userId;
    const { date, title, notes, drillIds, playerIds } = req.body;

    // 1. Validate
    if (!date || !title || !drillIds?.length || !playerIds?.length) {
      return res.status(400).json({
        success: false,
        message: 'Date, title, at least one drill, and at least one player required'
      });
    }

    // 2. Get coach's team
    const [team] = await db.query(
      `SELECT TeamID FROM team WHERE CoachID = ?`,
      [coachId]
    );
    if (!team.length) {
      return res.status(404).json({
        success: false,
        message: 'No team found for this coach'
      });
    }
    const teamId = team[0].TeamID;

    // 3. Create session
    const [result] = await db.query(
      `INSERT INTO trainingsession (CoachID, TeamID, title, date, notes)
       VALUES (?, ?, ?, ?, ?)`,
      [coachId, teamId, title, date, notes]
    );
    const sessionId = result.insertId;

    // 4. Link drills
    for (let i = 0; i < drillIds.length; i++) {
      await db.query(
        `INSERT INTO trainingsessiondrills (SessionID, DrillID, \`order\`)
         VALUES (?, ?, ?)`,
        [sessionId, drillIds[i], i]
      );
    }

    // 5. Assign players
    for (const playerId of playerIds) {
      await db.query(
        `INSERT INTO playersession (SessionID, PlayerID, status)
         VALUES (?, ?, 'Scheduled')`,
        [sessionId, playerId]
      );
    }

    res.status(201).json({
      success: true,
      message: 'Training session created successfully',
      data: { sessionId }
    });
  } catch (error) {
    console.error('Create session error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error'
    });
  }
}

function safeParseJSON(value) {
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  return value;
}

async function getCoachSessions(req, res) {
  try {
    const coachId = req.user.userId;

    const [sessions] = await db.query(
      `SELECT 
         s.SessionID AS id,
         s.title,
         s.date,
         s.notes,
         (SELECT JSON_ARRAYAGG(JSON_OBJECT('id', d.DrillID, 'drillName', d.drillName))
          FROM trainingsessiondrills tsd
          JOIN trainingdrill d ON tsd.DrillID = d.DrillID
          WHERE tsd.SessionID = s.SessionID) AS drills,
         (SELECT JSON_ARRAYAGG(
            JSON_OBJECT(
              'playerSessionId', ps.PlayerSessionID,
              'playerId', ps.PlayerID,
              'name', CONCAT(u.firstName, ' ', u.lastName),
              'status', ps.status,
              'coachNotes', ps.coachNotes
            )
          )
          FROM playersession ps
          JOIN player p ON ps.PlayerID = p.PlayerID
          JOIN user u ON p.PlayerID = u.UserID
          WHERE ps.SessionID = s.SessionID) AS players
       FROM trainingsession s
       WHERE s.CoachID = ?
       ORDER BY s.date DESC`,
      [coachId]
    );

    // Parse JSON strings (MySQL returns them as strings)
    const result = sessions.map(s => ({
      ...s,
      drills: s.drills ? safeParseJSON(s.drills) : [],
      players: s.players ? safeParseJSON(s.players) : [],
    }));

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Get coach sessions error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
}

async function updatePlayerSession(req, res) {
  try {
    const playerSessionId = req.params.id;
    const { status, coachNotes } = req.body;

    const validStatuses = ['Scheduled', 'Completed', 'Missed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be: Scheduled, Completed, Missed'
      });
    }

    const completedAt = status === 'Completed' ? new Date() : null;

    await db.query(
      `UPDATE playersession 
       SET status = ?, coachNotes = ?, completedAt = ?
       WHERE PlayerSessionID = ?`,
      [status, coachNotes, completedAt, playerSessionId]
    );

    res.json({
      success: true,
      message: 'Player session updated successfully'
    });
  } catch (error) {
    console.error('Update player session error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error'
    });
  }
}

async function getMyTrainingSessions(req, res) {
  try {
    const playerId = req.user.userId;

    const [rows] = await db.query(
      `SELECT 
         ps.PlayerSessionID AS id,
         ps.status,
         ps.completedAt,
         ps.coachNotes,
         s.SessionID AS sessionId,
         s.title,
         s.date,
         s.notes,
         COALESCE(
           JSON_ARRAYAGG(
             JSON_OBJECT(
               'drillName', d.drillName,
               'duration', d.duration,
               'coachingTips', d.coachingTips
             )
           ), JSON_ARRAY()
         ) AS drills_json,
         COALESCE(SUM(d.duration), 0) AS totalDuration
       FROM playersession ps
       JOIN trainingsession s ON ps.SessionID = s.SessionID
       LEFT JOIN trainingsessiondrills tsd ON s.SessionID = tsd.SessionID
       LEFT JOIN trainingdrill d ON tsd.DrillID = d.DrillID
       WHERE ps.PlayerID = ?
       GROUP BY ps.PlayerSessionID
       ORDER BY s.date ASC`,
      [playerId]
    );

  
    const sessions = rows.map(row => ({
      id: row.id,
      session: {
        id: row.sessionId,
        title: row.title,
        date: row.date,
        notes: row.notes || '',
        totalDuration: row.totalDuration || 0,
      },
      drills: safeParseJSON(row.drills_json) || [],
      status: row.status,
      coachNotes: row.coachNotes || '',
      completedAt: row.completedAt,
    }));

    res.json({ success: true, data: sessions });
  } catch (error) {
    console.error('Get my training sessions error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
}
async function getMyRecommendations(req, res) {
  try {
    const playerId = req.user.userId;

    const [recommendations] = await db.query(
      `SELECT 
         ptr.RecommendationID AS id,
         ptr.recommendation,
         ptr.PriorityLevel AS priorityLevel,
         ptr.focusArea,
         ptr.createdAt,
         d.DrillID AS drillId,
         d.drillName,
         d.drillCategory,
         d.duration,
         d.coachingTips
       FROM playertrainingrecommendation ptr
       JOIN trainingdrill d ON ptr.TrainingDrillID = d.DrillID
       WHERE ptr.PlayerID = ?
       ORDER BY 
         FIELD(ptr.PriorityLevel, 'Critical', 'High', 'Medium', 'Low'),
         ptr.createdAt DESC`,
      [playerId]
    );

    res.json({
      success: true,
      data: recommendations
    });
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error'
    });
  }
}

async function generatePlayerRecommendation(req, res) {
  try {
    const { playerId, note } = req.body;
    if (!playerId) {
      return res.status(400).json({
        success: false,
        message: 'playerId is required'
      });
    }

    const result = await trainingService.generatePlayerRecommendation(playerId, note);
    
    res.json({
      success: true,
      message: 'Recommendation generated successfully',
      data: result
    });
  } catch (error) {
    console.error('Generate player recommendation error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error'
    });
  }
}

// ── NEW: Generate team recommendation ──
async function generateTeamRecommendation(req, res) {
  try {
    const { teamId } = req.body;
    if (!teamId) {
      return res.status(400).json({
        success: false,
        message: 'teamId is required'
      });
    }

    const result = await trainingService.generateTeamRecommendation(teamId);
    
    res.json({
      success: true,
      message: 'Team recommendation generated successfully',
      data: result
    });
  } catch (error) {
    console.error('Generate team recommendation error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error'
    });
  }
}

// ── NEW: Get all player recommendations (for coach view) ──
async function getPlayerRecommendations(req, res) {
  try {
    const { playerId } = req.params;
    if (!playerId) {
      return res.status(400).json({
        success: false,
        message: 'playerId is required'
      });
    }

    const recommendations = await trainingModel.getPlayerRecommendations(playerId);
    
    res.json({
      success: true,
      data: recommendations
    });
  } catch (error) {
    console.error('Get player recommendations error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error'
    });
  }
}

// ── NEW: Get all team recommendations ──
async function getTeamRecommendations(req, res) {
  try {
    const { teamId } = req.params;
    if (!teamId) {
      return res.status(400).json({
        success: false,
        message: 'teamId is required'
      });
    }

    const recommendations = await trainingModel.getTeamRecommendations(teamId);
    
    res.json({
      success: true,
      data: recommendations
    });
  } catch (error) {
    console.error('Get team recommendations error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error'
    });
  }
}

async function updateRecommendationStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['Active', 'Completed'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be Active or Completed'
      });
    }

    await trainingModel.updateRecommendationStatus(id, status);

    res.json({
      success: true,
      message: 'Recommendation status updated successfully'
    });
  } catch (error) {
    console.error('Update recommendation status error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error'
    });
  }
}

async function getMyRecommendations(req, res) {
  try {
    const playerId = req.user.userId;
    const recommendations = await trainingModel.getPlayerRecommendations(playerId);
    
    res.json({
      success: true,
      data: recommendations
    });
  } catch (error) {
    console.error('Get my recommendations error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error'
    });
  }
}

async function getPlayerDevelopment(req, res) {
  try {
    const playerId = req.params.playerId;
    if (!playerId) {
      return res.status(400).json({ success: false, message: 'playerId is required' });
    }


    const score = await trainingModel.getLatestDevelopment(playerId);
    if (!score) {
     
      return res.status(404).json({ success: false, message: 'No development data found' });
    }

    res.json({ success: true, data: score });
  } catch (error) {
    console.error('Get player development error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
}

// ── Get team development scores ──
async function getTeamDevelopment(req, res) {
  try {
    const teamId = req.params.teamId;
    if (!teamId) {
      return res.status(400).json({ success: false, message: 'teamId is required' });
    }
    const scores = await trainingService.getTeamDevelopmentScores(teamId);
    res.json({ success: true, data: scores });
  } catch (error) {
    console.error('Get team development error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
}

// ── Get team player recommendations ──
async function getTeamPlayerRecommendations(req, res) {
  try {
    const teamId = req.params.teamId;
    if (!teamId) {
      return res.status(400).json({ success: false, message: 'teamId is required' });
    }
    const recommendations = await trainingService.getTeamPlayerRecommendations(teamId);
    res.json({ success: true, data: recommendations });
  } catch (error) {
    console.error('Get team player recommendations error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
}

// ── Get coach's team data (teamId + players) – used by training drills page ──
async function getCoachTeamData(req, res) {
  try {
    const coachId = req.user.userId;

    // Reuse the existing service to get team ID
    const teamId = await coachService.getTeamIdByCoachId(coachId);
    if (!teamId) {
      return res.status(404).json({
        success: false,
        message: "You don't have an assigned team yet. Please contact an admin.",
      });
    }

    // Fetch players (same query as getTeamRoster)
    const [players] = await db.query(
      `
      SELECT 
        p.PlayerID AS id,
        CONCAT(u.firstName, ' ', u.lastName) AS name,
        p.primaryPosition AS position,
        p.jerseyNumber,
        COALESCE(ROUND(AVG(mp.rating), 1), 0) AS overallRating
      FROM player p
      JOIN user u ON p.PlayerID = u.UserID
      LEFT JOIN matchplayerperformance mp ON p.PlayerID = mp.PlayerID
      WHERE p.TeamID = ?
      GROUP BY p.PlayerID, u.firstName, u.lastName, p.primaryPosition, p.jerseyNumber
      ORDER BY p.jerseyNumber ASC
      `,
      [teamId]
    );

    res.status(200).json({
      success: true,
      data: {
        teamId,
        players,
      },
    });
  } catch (error) {
    console.error("Get coach team data error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch coach team data",
    });
  }
}

async function getTeamPlayerRecommendations(req, res) {
  try {
    const teamId = req.params.teamId;
    const data = await trainingService.getTeamPlayerRecommendationsWithCooldown(teamId);
    res.json({ success: true, data });
  } catch (error) {
     console.error("Get team/player recommendations error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch team/player recommendations",
    });
  }
}

module.exports = {
  getAllDrills,
  getTeamRoster,
  createSession,
  getCoachSessions,
  updatePlayerSession,
  getMyTrainingSessions,
  getMyRecommendations,
  getPlayerSessions,
  generatePlayerRecommendation,
  generateTeamRecommendation,
  getPlayerRecommendations,
  getTeamRecommendations,
  updateRecommendationStatus,
  getPlayerDevelopment,
  getTeamDevelopment,
  getTeamPlayerRecommendations,
  getCoachTeamData,
};