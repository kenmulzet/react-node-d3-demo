
const express = require("express");
const cors = require("cors");
const { randomUUID } = require("crypto");
const db = require("./db");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get("/api/points", (req, res) => {
  try {
    const limit = Number(req.query.limit);

    const points =
      Number.isInteger(limit) && limit > 0
        ? db.prepare(
            "SELECT id, x, y FROM points LIMIT ?"
          ).all(limit)
        : db.prepare(
            "SELECT id, x, y FROM points"
          ).all();

    res.json(points);
  } catch (error) {
    console.error("GET failed:", error);
    res.status(500).json({ error: "Database query failed" });
  }
});

app.post("/api/points", (req, res) => {
  try {
    const { x, y } = req.body ?? {};

    if (
      typeof x !== "number" ||
      typeof y !== "number" ||
      !Number.isFinite(x) ||
      !Number.isFinite(y)
    ) {
      return res.status(400).json({
        error: "x and y must be finite numbers"
      });
    }

    const point = {
      id: randomUUID(),
      x,
      y
    };

    db.prepare(
      "INSERT INTO points (id, x, y) VALUES (?, ?, ?)"
    ).run(point.id, point.x, point.y);

    res.status(201).json(point);
  } catch (error) {
    console.error("POST failed:", error);
    res.status(500).json({ error: "Insert failed" });
  }
});

app.delete("/api/points/:id", (req, res) => {
  try {
    const result = db.prepare(
      "DELETE FROM points WHERE id = ?"
    ).run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({
        error: "Point not found"
      });
    }

    res.status(204).end();
  } catch (error) {
    console.error("DELETE failed:", error);
    res.status(500).json({ error: "Delete failed" });
  }
});

app.listen(PORT, () => {
  console.log(`API running at http://localhost:${PORT}`);
});
