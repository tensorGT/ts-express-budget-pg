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
