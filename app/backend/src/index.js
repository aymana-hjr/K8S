import express from "express";
import { pool } from "./db.js";

const app = express();
app.use(express.json());

app.get("/api/health", async (req, res) => {
  // petit ping DB
  const [rows] = await pool.query("SELECT 1 AS ok");
  res.json({ ok: true, db: rows?.[0]?.ok === 1 });
});

app.get("/api/tasks", async (req, res) => {
  const [rows] = await pool.query(
    "SELECT id, title, created_at FROM tasks ORDER BY id DESC"
  );
  res.json(rows);
});

app.post("/api/tasks", async (req, res) => {
  const title = (req.body?.title || "").trim();
  if (!title) return res.status(400).json({ error: "title required" });

  const [result] = await pool.query("INSERT INTO tasks(title) VALUES (?)", [
    title
  ]);

  const id = result.insertId;
  const [rows] = await pool.query(
    "SELECT id, title, created_at FROM tasks WHERE id=?",
    [id]
  );

  res.status(201).json(rows[0]);
});

app.delete("/api/tasks/:id", async (req, res) => {
  const id = Number(req.params.id);
  await pool.query("DELETE FROM tasks WHERE id=?", [id]);
  res.status(204).send();
});

const port = Number(process.env.PORT || 3000);

async function start() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  app.listen(port, () => console.log(`backend listening on ${port}`));
}

start().catch((err) => {
  console.error("Backend failed to start:", err);
  process.exit(1);
});