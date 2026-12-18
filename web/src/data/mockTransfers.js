// Transfer request state — lives in MatchDataContext when backend is ready
// status: "none" | "requested" | "clearance_requested" | "clearance_uploaded" | "approved" | "rejected"

export const mockTransfers = [
  // Example of an in-progress transfer
  {
    id: 1,
    playerId: 2, // Liam Jacobs
    playerName: "Liam Jacobs",
    recruiterId: 201,
    recruiterName: "Jordan Williams",
    recruiterOrg: "Cape Town FC",
    coachId: 101,
    coachName: "Coach Mokoena",
    status: "clearance_uploaded",
    requestedAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    clearanceFileName: "liam_jacobs_clearance.pdf",
    clearanceFileSize: "1.2 MB",
    clearanceUploadedAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
    clearanceLocalUrl: null,
    adminNote: null,
    completedAt: null,
  },
];

// Admin notifications for transfers
export const transferNotifications = [
  {
    id: 201,
    type: "transfer",
    message: "Jordan Williams initiated a transfer request for Liam Jacobs",
    time: "2 days ago",
    read: false,
    transferId: 1,
  },
  {
    id: 202,
    type: "transfer_clearance",
    message: "Coach Mokoena uploaded a clearance letter for Liam Jacobs transfer",
    time: "12 hours ago",
    read: false,
    transferId: 1,
  },
];