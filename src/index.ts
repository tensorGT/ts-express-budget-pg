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
