
const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(path.join(__dirname, "points.db"));

db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS points (
    id TEXT PRIMARY KEY,
    x REAL NOT NULL,
    y REAL NOT NULL
  )
`);

console.log("SQLite connected");

module.exports = db;
