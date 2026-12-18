const db = require("../config/db");

const getPendingRegistrations = async (req, res) => {
  try {

    const [users] = await db.execute(
      `SELECT
          UserID,
          firstName,
          lastName,
          email,
          role,
          registrationStatus,
          createdAt
       FROM user 
       WHERE registrationStatus = 'Pending'
       ORDER BY createdAt DESC`
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "No pending registrations found."
      });
    }

    res.status(200).json(users);

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
};


const approveRegistration = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await db.execute(
      `UPDATE user 
       SET registrationStatus = 'Approved'
       WHERE UserID = ?`,
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "User not found."
      });
    }

    res.status(200).json({
      message: "Registration approved successfully."
    });

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
};

const rejectRegistration = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await db.execute(
      `UPDATE user 
       SET registrationStatus = 'Rejected'
       WHERE UserID = ?`,
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "User not found."
      });
    }

    res.status(200).json({
      message: "Registration rejected successfully."
    });

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
};

const getRegistrationStatus = async (req, res) => {
  try {
    const userId = req.user.userId;

    const [rows] = await db.execute(
      `SELECT
          UserID,
          firstName,
          lastName,
          role,
          registrationStatus
       FROM user 
       WHERE UserID = ?`,
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: "User not found."
      });
    }

    res.status(200).json(rows[0]);

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
};


module.exports = {
    getPendingRegistrations,
    approveRegistration,
    rejectRegistration,
    getRegistrationStatus
};


