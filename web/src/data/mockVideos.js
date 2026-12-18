// Mock video data used for local demo since videos are selected via file chooser
// status: "pending_approval" | "approved" | "rejected"

export const mockMatchVideos = [
  {
    id: 1,
    matchId: 1,
    type: "match",
    title: "Full Match Highlights vs City Academy",
    description: "Key moments from our 3-1 win including both of Sipho's goals.",
    fileName: "city_academy_highlights.mp4",
    fileSize: "248 MB",
    uploadedBy: "Coach Mokoena",
    uploadedAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    status: "pending_approval",
    adminNote: null,
    localUrl: null, // set when file is selected via file chooser
  },
  {
    id: 2,
    matchId: 2,
    type: "match",
    title: "Northern Stars' Defensive Review",
    description: "Second half footage focusing on defensive positioning issues.",
    fileName: "northern_stars_review.mp4",
    fileSize: "190 MB",
    uploadedBy: "Coach Mokoena",
    uploadedAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    status: "approved",
    adminNote: null,
    localUrl: null,
  },
];

export const mockPlayerHighlights = [
  {
    id: 1,
    playerId: 1,
    matchId: 1,
    type: "highlight",
    title: "Sipho Dlamini's Top 5 Goals",
    description: "Best goal compilation from the 2026 season so far.",
    fileName: "sipho_goals_2026.mp4",
    fileSize: "120 MB",
    uploadedBy: "Coach Mokoena",
    uploadedAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    status: "pending_approval",
    adminNote: null,
    localUrl: null,
  },
  {
    id: 2,
    playerId: 2,
    matchId: 1,
    type: "highlight",
    title: "Liam Jacobs's Assist Highlights",
    description: "All 3 assists from the City Academy match.",
    fileName: "liam_assists_city.mp4",
    fileSize: "80 MB",
    uploadedBy: "Coach Mokoena",
    uploadedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    status: "approved",
    adminNote: null,
    localUrl: null,
  },
];

// Admin notifications for video uploads
export const videoNotifications = [
  {
    id: 101,
    type: "video_upload",
    message: "Coach Mokoena uploaded a match video for vs City Academy",
    time: "5 hours ago",
    read: false,
    videoId: 1,
    videoType: "match",
  },
  {
    id: 102,
    type: "video_upload",
    message: "Coach Mokoena uploaded a highlight reel for Sipho Dlamini",
    time: "3 hours ago",
    read: false,
    videoId: 1,
    videoType: "highlight",
  },
];