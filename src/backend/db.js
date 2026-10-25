import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync("../../habits.db");
db.exec(`PRAGMA foreign_keys=ON`);
db.exec(`
    CREATE TABLE IF NOT EXISTS users(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password_hash TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS habits(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('boolean', 'quantity', 'count')),
    color TEXT NOT NULL
    );


    CREATE TABLE IF NOT EXISTS habit_values(
    habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    value INTEGER NOT NULL CHECK (value IN (0,1)),
    PRIMARY KEY (habit_id, date), 
    );
    `);
export default db;
