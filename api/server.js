const express = require("express");
const path = require("path");
require("dotenv").config();

const db = require("./config/db");

const corsMiddleware = require("./middleware/cors");
const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const playerRoutes = require("./routes/player.routes");
const matchRoutes = require("./routes/match.routes");
const performanceRoutes = require("./routes/performance.routes");
const recruiterRoutes = require("./routes/recruiter.routes");
const messageRoutes = require("./routes/message.routes");
const notificationRoutes = require("./routes/notification.routes");
const taskRoutes = require("./routes/task.routes");
const coachRoutes = require("./routes/coach.routes");
//njaka
const teamRoutes = require("./routes/team.routes");
const securityRoutes = require("./routes/security.routes");
//Mangethe (for debugging purposes)
const adminRoutes = require("./routes/admin.routes");
const mediaRoutes = require("./routes/media.routes");
const progressRoutes = require("./routes/progress.routes");
const healthRoutes = require("./routes/health.routes");



const transferRoutes = require("./routes/transfer.routes");

const recommendationRoutes = require("./routes/recommendation.routes"); 

const trainingRoutes = require('./routes/training.routes');

const developmentRoutes = require("./routes/development.routes");

const app = express();

const PORT = process.env.PORT || 5000;

// Middleware
app.use(corsMiddleware);
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
// Test route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "FirstTouch API is running",
  });
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/players", playerRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/performance", performanceRoutes);
app.use("/api/recruiter", recruiterRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/tasks", taskRoutes);
//Mangethe
app.use("/api/admin", adminRoutes);
app.use("/api/media", mediaRoutes);
app.use("/uploads", express.static("uploads"));
app.use("/api/health", healthRoutes);

//njaka
app.use("/api/team", teamRoutes); //coach
app.use("/api/security", securityRoutes);
app.use("/api/coach", coachRoutes);
app.use("/api/recommendations", recommendationRoutes);

app.use("/api/recruiter/transfer", transferRoutes);

app.use("/api/teams", teamRoutes);//admin

app.use('/api/training', trainingRoutes);


const jwt = require('jsonwebtoken');

app.use("/uploads", express.static(path.join(__dirname, "uploads")));
// Health check
app.get("/api/health", async (req, res) => {
  try {
    const [rows] = await db.execute("SELECT DATABASE() AS dbName");
    res.json({
      success: true,
      message: "Backend connected to MySQL successfully",
      database: rows[0].dbName,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Database connection failed",
      error: error.message,
    });
  }
});

app.use("/api/progress", progressRoutes);

app.use("/api/development", developmentRoutes);

// Start server
app.listen(PORT, "0.0.0.0", () => {
  console.log(`FirstTouch API running on http://localhost:${PORT}`);
});


