
-- SQL to run in Supabase SQL Editor

-- 1. Create Transactions Table
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  amount DECIMAL(12, 2) NOT NULL,
  category TEXT NOT NULL, -- 'Food', 'Transport', 'Shopping', 'Housing', 'Entertainment', 'Health', 'Other'
  merchant TEXT,
  transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
  type TEXT CHECK (type IN ('expense', 'income')) DEFAULT 'expense',
  note TEXT,
  source TEXT DEFAULT 'manual', -- 'manual', 'csv', 'ocr'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Enable RLS (Row Level Security)
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- 3. Create Policies
CREATE POLICY "Users can view their own transactions" 
  ON transactions FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own transactions" 
  ON transactions FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own transactions" 
  ON transactions FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own transactions" 
  ON transactions FOR DELETE 
  USING (auth.uid() = user_id);

-- 4. Create an index for performance
CREATE INDEX idx_transactions_user_date ON transactions(user_id, transaction_date DESC);
