// Ghumoro production backend starter (Node.js + Express).
// Install: npm install express helmet cors express-rate-limit dotenv zod pg
// IMPORTANT: Add real provider credentials only as server environment variables.
import express from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import pg from "pg";
import crypto from "node:crypto";
import "dotenv/config";

const app = express();
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined });
app.use(helmet());
app.use(cors({ origin: process.env.ALLOWED_ORIGIN, methods: ["GET","POST"], credentials: true }));
app.use(express.json({ limit: "20kb" }));
app.use("/api", rateLimit({ windowMs: 60_000, limit: 30 }));

const bookingSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(20),
  email: z.string().email().optional().or(z.literal("")),
  tripCode: z.enum(["ANNAPURNA","POKHARA","KATHMANDU","CHITWAN","CUSTOM"]),
  startDate: z.string().date(),
  days: z.number().int().min(1).max(45),
  travellers: z.number().int().min(1).max(30),
  notes: z.string().max(1500).optional()
});

// Public booking request. Price is calculated/approved by server in a real deployment.
app.post("/api/bookings", async (req, res) => {
  const parsed = bookingSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid booking details" });
  const b = parsed.data;
  const id = "GH-" + crypto.randomBytes(5).toString("hex").toUpperCase();
  try {
    await pool.query(
      `INSERT INTO bookings(id, customer_name, phone, email, trip_code, start_date, days, travellers, notes, status, payment_status)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,'NEW','UNPAID')`,
      [id,b.customerName,b.phone,b.email||null,b.tripCode,b.startDate,b.days,b.travellers,b.notes||null]
    );
    res.status(201).json({ bookingId: id, status: "NEW", message: "Request received. Ghumoro will confirm availability and price." });
  } catch { res.status(500).json({ error: "Could not create booking" }); }
});

// Payment intent: after booking and quote approval, create a server-calculated amount.
// Provider-specific request/signature fields must follow the merchant's current official docs.
app.post("/api/bookings/:id/payment-intent", async (req,res) => {
  const provider = z.enum(["ESEWA","KHALTI"]).safeParse(req.body.provider);
  if (!provider.success) return res.status(400).json({error:"Unsupported payment provider"});
  const { rows } = await pool.query("SELECT id, approved_amount_paisa, status, payment_status FROM bookings WHERE id=$1", [req.params.id]);
  const b = rows[0];
  if (!b || b.status !== "CONFIRMED" || !b.approved_amount_paisa) return res.status(409).json({error:"Booking must be confirmed and priced before payment"});
  if (b.payment_status === "PAID") return res.status(409).json({error:"Booking already paid"});
  // TODO: Call the selected provider's official server-side payment initiation API.
  // Persist provider reference + unique transaction UUID before returning checkout URL.
  res.status(501).json({error:"Payment provider credentials and merchant-specific integration are not configured yet"});
});

// Provider return URLs are NOT proof of payment. Implement a provider-specific server-to-server
// status lookup using stored transaction references. Only that verified response can mark PAID.
app.post("/api/payments/:provider/verify", async (req,res) => {
  res.status(501).json({error:"Verification adapter must be implemented against current merchant documentation"});
});

// Admin routes must be protected by real authentication + role checks before deployment.
// Do not expose booking list/status endpoints publicly.
app.listen(process.env.PORT || 3000, () => console.log("Ghumoro API listening"));
