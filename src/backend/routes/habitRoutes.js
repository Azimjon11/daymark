import express from "express";
import db from "../db.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(requireAuth);

const habitTypes = new Set(["boolean", "quantity", "count"]);
const colorPattern = /^#[\da-f]{6}$/i;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

function isValidDate(value) {
  if (typeof value !== "string" || !datePattern.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function validateHabit(body) {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const type = body?.type;
  const color = body?.color;
  const unit = type === "boolean"
    ? null
    : typeof body?.unit === "string"
      ? body.unit.trim()
      : "";

  if (name.length < 1 || name.length > 48) {
    return { error: "Habit name must be between 1 and 48 characters." };
  }
  if (!habitTypes.has(type)) return { error: "Choose a supported habit type." };
  if (typeof color !== "string" || !colorPattern.test(color)) {
    return { error: "Choose a valid 6-digit hex color." };
  }
  if (type !== "boolean" && (unit.length < 1 || unit.length > 16)) {
    return { error: "Unit must be between 1 and 16 characters for this habit type." };
  }
  return { value: { name, type, unit, color } };
}

function serializeHabits(rows) {
  const entriesByHabit = new Map(rows.map((row) => [row.id, {}]));
  if (rows.length) {
    const ids = rows.map((row) => row.id);
    const typesByHabit = new Map(rows.map((row) => [row.id, row.type]));
    const placeholders = ids.map(() => "?").join(", ");
    const entries = db.prepare(
      `SELECT habit_id, date, value FROM habit_values WHERE habit_id IN (${placeholders}) ORDER BY date`,
    ).all(...ids);
    for (const entry of entries) {
      entriesByHabit.get(entry.habit_id)[entry.date] =
        typesByHabit.get(entry.habit_id) === "boolean" ? entry.value === 1 : entry.value;
    }
  }

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    type: row.type,
    ...(row.unit ? { unit: row.unit } : {}),
    color: row.color,
    values: entriesByHabit.get(row.id),
  }));
}

function serializeHabit(row) {
  return serializeHabits([row])[0];
}

function getOwnedHabit(userId, habitId) {
  return db.prepare(
    "SELECT * FROM habits WHERE id = ? AND user_id = ?",
  ).get(habitId, userId);
}

function parseHabitId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

router.get("/", (request, response) => {
  const rows = db.prepare(
    "SELECT * FROM habits WHERE user_id = ? ORDER BY id",
  ).all(request.userId);
  return response.json({ habits: serializeHabits(rows) });
});

router.post("/", (request, response) => {
  const validated = validateHabit(request.body);
  if (validated.error) return response.status(400).json({ error: validated.error });

  const { name, type, unit, color } = validated.value;
  const now = Date.now();
  const result = db.prepare(`
    INSERT INTO habits (user_id, name, type, unit, color, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(request.userId, name, type, unit, color, now, now);
  const habit = getOwnedHabit(request.userId, Number(result.lastInsertRowid));
  return response.status(201).json({ habit: serializeHabit(habit) });
});

router.patch("/:habitId", (request, response) => {
  const habitId = parseHabitId(request.params.habitId);
  if (!habitId) return response.status(400).json({ error: "Invalid habit ID." });

  const current = getOwnedHabit(request.userId, habitId);
  if (!current) return response.status(404).json({ error: "Habit not found." });

  const validated = validateHabit(request.body);
  if (validated.error) return response.status(400).json({ error: validated.error });

  const { name, type, unit, color } = validated.value;
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(`
      UPDATE habits
      SET name = ?, type = ?, unit = ?, color = ?, updated_at = ?
      WHERE id = ? AND user_id = ?
    `).run(name, type, unit, color, Date.now(), habitId, request.userId);
    if (current.type !== type) {
      db.prepare("DELETE FROM habit_values WHERE habit_id = ?").run(habitId);
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  return response.json({ habit: serializeHabit(getOwnedHabit(request.userId, habitId)) });
});

router.delete("/:habitId", (request, response) => {
  const habitId = parseHabitId(request.params.habitId);
  if (!habitId) return response.status(400).json({ error: "Invalid habit ID." });

  const result = db.prepare(
    "DELETE FROM habits WHERE id = ? AND user_id = ?",
  ).run(habitId, request.userId);
  if (result.changes === 0) return response.status(404).json({ error: "Habit not found." });
  return response.status(204).end();
});

router.put("/:habitId/values/:date", (request, response) => {
  const habitId = parseHabitId(request.params.habitId);
  const { date } = request.params;
  if (!habitId) return response.status(400).json({ error: "Invalid habit ID." });
  if (!isValidDate(date)) return response.status(400).json({ error: "Date must be a real YYYY-MM-DD date." });

  const habit = getOwnedHabit(request.userId, habitId);
  if (!habit) return response.status(404).json({ error: "Habit not found." });

  const input = request.body?.value;
  let value;
  if (habit.type === "boolean") {
    if (typeof input !== "boolean") {
      return response.status(400).json({ error: "Boolean habits require a true or false value." });
    }
    value = input ? 1 : 0;
  } else {
    if (typeof input !== "number" || !Number.isFinite(input) || input < 0 || input > 1_000_000_000) {
      return response.status(400).json({ error: "Habit values must be non-negative finite numbers." });
    }
    if (habit.type === "count" && !Number.isInteger(input)) {
      return response.status(400).json({ error: "Count values must be whole numbers." });
    }
    value = input;
  }

  db.prepare(`
    INSERT INTO habit_values (habit_id, date, value)
    VALUES (?, ?, ?)
    ON CONFLICT(habit_id, date) DO UPDATE SET value = excluded.value
  `).run(habitId, date, value);

  return response.json({
    habitId,
    date,
    value: habit.type === "boolean" ? value === 1 : value,
  });
});

export default router;
