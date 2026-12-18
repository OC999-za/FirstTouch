// Mock conversations and messages — used when backend is unavailable
// Mirrors the shape the real API returns so swapping is one line

export const mockConversations = {
  // Recruiter inbox — keyed by coach UserID
  recruiter: [
    {
      otherId: 101,
      otherFirstName: "Coach",
      otherLastName: "Mokoena",
      otherRole: "coach",
      lastMessage: "I have uploaded his latest match performance summary.",
      createdAt: new Date(Date.now() - 1000 * 60 * 32).toISOString(), // 32 min ago
      unread: true,
    },
    {
      otherId: 102,
      otherFirstName: "Coach",
      otherLastName: "Sithole",
      otherRole: "coach",
      lastMessage:
        "The U19 squad is available for scouting sessions next week.",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(), // yesterday
      unread: false,
    },
    {
      otherId: 103,
      otherFirstName: "Coach",
      otherLastName: "Dlamini",
      otherRole: "coach",
      lastMessage: "Sure, I can arrange a trial session.",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(), // 3 days ago
      unread: false,
    },
  ],

  // Coach inbox — keyed by recruiter UserID
  coach: [
    {
      otherId: 201,
      otherFirstName: "Jordan",
      otherLastName: "Williams",
      otherRole: "recruiter",
      lastMessage: "Interested in viewing Sipho Dlamini's recent match data.",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 hrs ago
      unread: true,
    },
    {
      otherId: 202,
      otherFirstName: "Sarah",
      otherLastName: "Khumalo",
      otherRole: "recruiter",
      lastMessage: "Can we schedule a call about your U19 squad?",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(), // yesterday
      unread: false,
    },
  ],
};

export const mockThreads = {
  101: [
    {
      MessageID: 1,
      senderId: "ME",
      receiverId: "THEM",
      message:
        "Hi Coach Mokoena, I am interested in learning more about Sipho Dlamini.",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    },
    {
      MessageID: 2,
      senderId: "THEM",
      receiverId: "ME",
      message:
        "Hello Jordan, great to hear from you. Sipho has been in excellent form this season.",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2.5).toISOString(),
    },
    {
      MessageID: 3,
      senderId: "ME",
      receiverId: "THEM",
      message:
        "That is great to hear. Could you share his recent match performance data?",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    },
    {
      MessageID: 4,
      senderId: "THEM",
      receiverId: "ME",
      message:
        "I have uploaded his latest match performance summary. You can find it on his profile.",
      createdAt: new Date(Date.now() - 1000 * 60 * 32).toISOString(),
    },
  ],
  102: [
    {
      MessageID: 5,
      senderId: "ME",
      receiverId: "THEM",
      message:
        "Coach Sithole, do you have any U19 players available for trials next month?",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 27).toISOString(),
    },
    {
      MessageID: 6,
      senderId: "THEM",
      receiverId: "ME",
      message: "The U19 squad is available for scouting sessions next week.",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
    },
  ],
  201: [
    {
      MessageID: 7,
      senderId: "THEM",
      receiverId: "ME",
      message:
        "Hi Coach Mokoena, I am interested in learning more about Sipho Dlamini.",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    },
    {
      MessageID: 8,
      senderId: "ME",
      receiverId: "THEM",
      message:
        "Hello Jordan, great to hear from you. Sipho has been in excellent form this season.",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2.5).toISOString(),
    },
    {
      MessageID: 9,
      senderId: "THEM",
      receiverId: "ME",
      message:
        "That is great to hear. Could you share his recent match performance data?",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    },
    {
      MessageID: 10,
      senderId: "ME",
      receiverId: "THEM",
      message:
        "I have uploaded his latest match performance summary. You can find it on his profile.",
      createdAt: new Date(Date.now() - 1000 * 60 * 32).toISOString(),
    },
  ],
  202: [
    {
      MessageID: 11,
      senderId: "THEM",
      receiverId: "ME",
      message: "Coach Mokoena, can we schedule a call about your U19 squad?",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 31).toISOString(),
    },
    {
      MessageID: 12,
      senderId: "ME",
      receiverId: "THEM",
      message: "Of course. I am available Wednesday after 14:00.",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(),
    },
  ],
};
