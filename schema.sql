CREATE TABLE bookings (
  id TEXT PRIMARY KEY,
  customer_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(254),
  trip_code VARCHAR(30) NOT NULL,
  start_date DATE NOT NULL,
  days SMALLINT NOT NULL CHECK (days BETWEEN 1 AND 45),
  travellers SMALLINT NOT NULL CHECK (travellers BETWEEN 1 AND 30),
  notes TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'NEW'
    CHECK (status IN ('NEW','CONTACTED','CONFIRMED','CANCELLED')),
  approved_amount_paisa BIGINT,
  payment_status VARCHAR(20) NOT NULL DEFAULT 'UNPAID'
    CHECK (payment_status IN ('UNPAID','PENDING','PAID','REFUNDED','FAILED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payment_transactions (
  id BIGSERIAL PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id),
  provider VARCHAR(10) NOT NULL CHECK (provider IN ('ESEWA','KHALTI')),
  provider_transaction_id TEXT,
  provider_reference TEXT NOT NULL UNIQUE,
  amount_paisa BIGINT NOT NULL CHECK (amount_paisa > 0),
  status VARCHAR(20) NOT NULL DEFAULT 'INITIATED'
    CHECK (status IN ('INITIATED','PENDING','PAID','FAILED','REFUNDED')),
  verified_at TIMESTAMPTZ,
  raw_verified_response JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX bookings_created_at_idx ON bookings(created_at DESC);
CREATE INDEX bookings_status_idx ON bookings(status);
CREATE INDEX payment_booking_idx ON payment_transactions(booking_id);
