// Database setup: SQLite version of sql/create.sql (table + seed rows).
// Built-in SQLite (Node 22.5+): no native module to compile on deploy.
const { DatabaseSync } = require("node:sqlite");

const db = new DatabaseSync(process.env.DB_PATH || "recipes.db");

db.exec(`
  CREATE TABLE IF NOT EXISTS recipes (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       VARCHAR(100) NOT NULL,
    making_time VARCHAR(100) NOT NULL,
    serves      VARCHAR(100) NOT NULL,
    ingredients VARCHAR(300) NOT NULL,
    cost        INTEGER NOT NULL,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Seed rows from sql/create.sql (only if the table is empty).
const { n } = db.prepare("SELECT COUNT(*) AS n FROM recipes").get();
if (n === 0) {
  const insert = db.prepare(`
    INSERT INTO recipes (id, title, making_time, serves, ingredients, cost, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insert.run(1, "チキンカレー", "45分", "4人", "玉ねぎ,肉,スパイス", 1000, "2016-01-10 12:10:12", "2016-01-10 12:10:12");
  insert.run(2, "オムライス", "30分", "2人", "玉ねぎ,卵,スパイス,醤油", 700, "2016-01-11 13:10:12", "2016-01-11 13:10:12");
}

module.exports = db;
