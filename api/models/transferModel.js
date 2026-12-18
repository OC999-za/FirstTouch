const db = require("../config/db");

async function getActiveWindows(region = "All") {
  const now = new Date();
  const [rows] = await db.query(
    `
        SELECT * FROM transferwindow 
        WHERE isActive = TRUE 
        AND (region = ? OR region = 'All')
        AND startDate <= ? AND endDate >= ?
        `,
    [region, now, now],
  );
  return rows;
}

async function isTransferWindowOpen(region = "All") {
  const windows = await getActiveWindows(region);
  return windows.length > 0;
}

async function createTransferWindow(windowData) {
  const {
    windowName,
    region,
    startDate,
    endDate,
    isActive = true,
  } = windowData;

  const [result] = await db.query(
    `
        INSERT INTO transferwindow (windowName, region, startDate, endDate, isActive)
        VALUES (?, ?, ?, ?, ?)
        `,
    [windowName, region, startDate, endDate, isActive],
  );
  return result.insertId;
}

async function updateTransferWindow(windowId, updates) {
  const allowedFields = [
    "windowName",
    "region",
    "startDate",
    "endDate",
    "isActive",
  ];
  const setClauses = [];
  const params = [];

  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      setClauses.push(`${field} = ?`);
      params.push(updates[field]);
    }
  }

  if (setClauses.length === 0) return;

  params.push(windowId);
  await db.query(
    `
        UPDATE transferwindow 
        SET ${setClauses.join(", ")} 
        WHERE WindowID = ?
        `,
    params,
  );
}

module.exports = {
  getActiveWindows,
  isTransferWindowOpen,
  createTransferWindow,
  updateTransferWindow,
};


