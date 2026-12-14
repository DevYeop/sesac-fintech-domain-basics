CREATE TABLE IF NOT EXISTS student_payment_orders (
  order_id text PRIMARY KEY,
  amount integer NOT NULL CHECK (amount > 0),
  mode text NOT NULL CHECK (mode IN ('mock', 'toss-test')),
  created_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'pending', 'declined', 'paid')),
  payment_key text UNIQUE,
  approved_at timestamptz,
  CHECK ((payment_key IS NULL) = (approved_at IS NULL)),
  CHECK ((status = 'paid') = (approved_at IS NOT NULL))
);
