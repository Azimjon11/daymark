import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync(":memory:");
db.exec(`
    CREATE TABLE IF NOT EXISTS habits(
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type='boolean'),
    color TEXT NOT NULL
    )
    CREATE TABLE IF NOT EXISTS habit_values(
    habit_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    value INTEGER NOT NULL CHECK (value IN (0,1)),
    PRIMARY KEY (habit_id, date), 
    FOREIGN KEY (habit_id)
        REFERENCES habits(id)
        ON DELETE CASCADE
    )
    `);
export default db