const db = require("../config/db");
const crypto = require("crypto");
const { sendPasswordResetEmail } = require("../utils/email");

const userService = require("../services/userService");

const healthCheck = async (req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT DATABASE() AS databaseName"
    );

    res.json({
      success: true,
      message: "Backend connected to MySQL successfully",
      database: rows[0].databaseName,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Database connection failed",
      error: error.message,
    });
  }
};

const getAllUsers = async (req, res) => {
  try {
    const [users] = await db.execute(`
      SELECT 
        UserID,
        role,
        firstName,
        lastName,
        email,
        phoneNumber,
        isVerified,
        isActive,
        createdAt,
        updatedAt
      FROM user       ORDER BY createdAt DESC
    `);

    res.json({
      success: true,
      data: users,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve users",
      error: error.message,
    });
  }
};


const getProfile = async (req, res) => {
    try {
        const userId = req.user.userId;

        const [rows] = await db.execute(
       `SELECT UserID, 
       firstName, 
       lastName, 
       email, 
       role
       FROM user         WHERE UserID = ?`,
        [userId]
      );


      if (rows.length === 0) {
        return res.status(404).json({
        message: "User not found"
        });
      }

    res.status(200).json(rows[0]); //Return user info/data

    } catch (error) {
      res.status(500).json({
       error: error.message
      });
    }
};


const updateProfile = async (req, res) => {
    try {
        const userId = req.user.userId;

        //get the user info
        const firstName = req.body.firstName;
        const lastName = req.body.lastName;
        const phoneNumber = req.body.phoneNumber;

        await db.execute(
         `UPDATE user          SET firstName = ?, 
         lastName = ?, 
         phoneNumber = ?
         WHERE UserID = ?`,
         [firstName, lastName, phoneNumber, userId]
        );

        res.status(200).json({
          message: "Profile updated"
        });

    } catch (error) {

      res.status(500).json({
        error: error.message
      });

    }
};

async function getCoaches(req, res) {
    try {
        if (req.user.role !== 'Recruiter' && req.user.role !== 'Admin') {
            return res.status(403).json({ success: false, message: "Access denied" });
        }
        const coaches = await userService.getCoaches();
        res.json(coaches);
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

async function getRecruiters(req, res) {
    try {
        if (req.user.role !== 'Coach' && req.user.role !== 'Admin') {
            return res.status(403).json({ success: false, message: "Access denied" });
        }
        const recruiters = await userService.getRecruiters();
        res.json(recruiters);
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}
const bcrypt = require("bcryptjs");

const changePassword = async (req, res) => {
  try {
    const userId = req.user.userId;

    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Current password and new password are required."
      });
    }

    const [users] = await db.execute(
      "SELECT passwordHash FROM user WHERE UserID = ?",
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "User not found."
      });
    }

    const user = users[0];

    const passwordMatches = await bcrypt.compare(
      currentPassword,
      user.passwordHash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Current password is incorrect."
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await db.execute(
      "UPDATE user SET passwordHash = ? WHERE UserID = ?",
      [hashedPassword, userId]
    );

    res.status(200).json({
      message: "Password changed successfully."
    });

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
};

const deactivateAccount = async (req, res) => {
  try {
    const userId = req.user.userId;

    const [result] = await db.execute(
      `UPDATE user        SET isActive = FALSE
       WHERE UserID = ?`,
      [userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "User not found."
      });
    }

    res.status(200).json({
      message: "Account deactivated successfully."
    });

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
};


const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        message: "Email is required."
      });
    }

    const [users] = await db.execute(
      "SELECT UserID, email FROM user WHERE email = ?",
      [email]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "No account found with that email."
      });
    }

    const user = users[0];

    // Generate a secure random token
    const resetToken = crypto.randomBytes(32).toString("hex");

    // Token expires in 1 hour
    const expiry = new Date(Date.now() + 60 * 60 * 1000);

    // Save token and expiry
    await db.execute(
      `UPDATE user        SET resetPasswordToken = ?,
           resetPasswordExpires = ?
       WHERE UserID = ?`,
      [resetToken, expiry, user.UserID]
    );

    // Create reset link
    const resetLink = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

    // Send email
    await sendPasswordResetEmail(user.email, resetLink);

    res.status(200).json({
      message: "Password reset email sent successfully."
    });

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
};


const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { newPassword } = req.body;

    if (!newPassword) {
      return res.status(400).json({
        message: "New password is required."
      });
    }

    // user with a valid token
    const [users] = await db.execute(
      `SELECT UserID
       FROM user        WHERE resetPasswordToken = ?
       AND resetPasswordExpires > NOW()`,
      [token]
    );

    if (users.length === 0) {
      return res.status(400).json({
        message: "Invalid or expired reset token."
      });
    }

    const user = users[0];

    const hashedPassword = await bcrypt.hash(newPassword, 10);

  
    await db.execute(  // Update the password and clear the reset token
      `UPDATE user        SET passwordHash = ?,
           resetPasswordToken = NULL,
           resetPasswordExpires = NULL
       WHERE UserID = ?`,
      [hashedPassword, user.UserID]
    );

    res.status(200).json({
      message: "Password reset successfully."
    });

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
};



const activatePlayer = async (req, res) => {
    try {

        const {
            email,
            activationCode,
            newPassword
        } = req.body;

        if (!email || !activationCode || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Email, activation code and new password are required."
            });
        }

        const [users] = await db.execute(
            `
            SELECT *
            FROM user             WHERE email = ?
            `,
            [email]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Player not found."
            });
        }

        const user = users[0];

        if (user.isActive) {
            return res.status(400).json({
                success: false,
                message: "Account is already activated."
            });
        }

        if (user.activationCode !== activationCode) {
            return res.status(400).json({
                success: false,
                message: "Invalid activation code."
            });
        }

        if (new Date() > new Date(user.activationCodeExpires)) {
            return res.status(400).json({
                success: false,
                message: "Activation code has expired."
            });
        }

        const passwordHash = await bcrypt.hash(newPassword, 10);

        await db.execute(
            `
            UPDATE user             SET
                passwordHash = ?,
                isActive = TRUE,
                activationCode = NULL,
                activationCodeExpires = NULL
            WHERE UserID = ?
            `,
            [
                passwordHash,
                user.UserID
            ]
        );

        res.status(200).json({
            success: true,
            message: "Account activated successfully."
        });

    }
    catch (error) {

        res.status(500).json({
            success: false,
            error: error.message
        });

    }
};

// ── Get any user by ID (admin viewing others) ──
const getUserById = async (req, res) => {
    try {
        const userId = req.params.id;
        const [rows] = await db.execute(
            `SELECT UserID, firstName, lastName, email, role, phoneNumber, isVerified, isActive, createdAt
             FROM user WHERE UserID = ?`,
            [userId]
        );
        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: "User not found." });
        }
        res.status(200).json({ success: true, user: rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};



module.exports = {
  getUserById,
  healthCheck,
  getAllUsers,
  getProfile,
  updateProfile,
  getCoaches,
  getRecruiters,
  changePassword,
  deactivateAccount,
  forgotPassword,
  resetPassword,
  activatePlayer
};



