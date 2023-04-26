CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(80) UNIQUE NOT NULL,
  monthly_limit_cents INTEGER NOT NULL CHECK (monthly_limit_cents >= 0)
);

CREATE TABLE IF NOT EXISTS expenses (
