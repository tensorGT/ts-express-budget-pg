import express, { NextFunction, Request, Response } from "express";
import fs from "fs";
import path from "path";
import { Pool } from "pg";

interface CategoryRow {
  id: number;
  name: string;
  monthly_limit_cents: number;
}

interface ExpenseJoinedRow {
  id: number;
  amount_cents: number;
  note: string;
  spent_at: string;
  category_name: string;
}

interface CreateExpenseBody {
  categoryId: number;
  amountCents: number;
  note?: string;
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgres://postgres:postgres@localhost:5432/budget_db",
});

async function runMigrations(): Promise<void> {
  const sql = fs.readFileSync(path.join(__dirname, "../migrations/001_init.sql"), "utf8");
  await pool.query(sql);
}

const app = express();
app.use(express.json());

app.get("/categories", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await pool.query<CategoryRow>("SELECT id, name, monthly_limit_cents FROM categories ORDER BY id");
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

app.post("/categories", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const limit = Number(req.body.monthlyLimitCents);
    if (!name || !Number.isInteger(limit) || limit < 0) {
      res.status(400).json({ error: "invalid category name or monthlyLimitCents" });
      return;
    }
    const result = await pool.query<CategoryRow>(
      "INSERT INTO categories (name, monthly_limit_cents) VALUES ($1, $2) RETURNING id, name, monthly_limit_cents",
      [name, limit]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

app.get("/expenses", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await pool.query<ExpenseJoinedRow>(
      `SELECT e.id, e.amount_cents, e.note, e.spent_at, c.name AS category_name
       FROM expenses e
       JOIN categories c ON c.id = e.category_id
       ORDER BY e.spent_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

app.post("/expenses", async (req: Request<unknown, unknown, CreateExpenseBody>, res: Response, next: NextFunction) => {
  try {
    const { categoryId, amountCents, note } = req.body;
    if (!Number.isInteger(categoryId) || !Number.isInteger(amountCents) || amountCents <= 0) {
      res.status(400).json({ error: "categoryId and positive integer amountCents required" });
      return;
    }
    const result = await pool.query(
      "INSERT INTO expenses (category_id, amount_cents, note) VALUES ($1, $2, $3) RETURNING id, category_id, amount_cents, note, spent_at",
      [categoryId, amountCents, note ?? ""]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  res.status(500).json({ error: err.message });
});

const port = Number(process.env.PORT) || 4000;
runMigrations()
  .then(() => {
    app.listen(port, () => console.log("typed-budget-api running on " + port));
  })
  .catch((err: Error) => {
    console.error("migration failed:", err.message);
    process.exit(1);
  });
