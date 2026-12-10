import { pgTable, serial, integer, text } from "drizzle-orm/pg-core";

/**
 * Trade licence applications flowing through the MCC (Mangaluru City
 * Corporation) verification -> inspection -> fee -> decision workflow.
 * Storage is PostgreSQL (Neon's free tier in production; any Postgres
 * works — including a local one for development).
 */
export const applications = pgTable("applications", {
  id: serial("id").primaryKey(),
  applicantName: text("applicant_name").notNull(),
  applicantNameKn: text("applicant_name_kn").notNull(),
  phone: text("phone").notNull(),
  businessName: text("business_name").notNull(),
  businessNameKn: text("business_name_kn").notNull(),
  tradeType: text("trade_type").notNull(), // FISH | MEAT | HOTEL | BAR | KIRANA | FRUIT
  ward: text("ward").notNull(), // ward name key, see WARDS in lib/domain.ts
  zone: text("zone").notNull().default("C"), // A (central) | B | C
  address: text("address").notNull(),
  areaSqft: integer("area_sqft").notNull().default(0),
  applyDate: text("apply_date").notNull(), // ISO yyyy-mm-dd
  status: text("status").notNull().default("NEW"),
  // Status: NEW | DOCS_VERIFIED | INSPECTION_DONE | FEE_PAID | AWAITING_APPROVAL | APPROVED | REJECTED | RETURNED
  // (AWAITING_APPROVAL kept as the canonical name for the final step.)

  // Step 1: document verification (JSON string: { [docKey]: true })
  docs: text("docs").notNull().default("{}"),
  docsVerified: integer("docs_verified").notNull().default(0), // 0/1
  docNote: text("doc_note").notNull().default(""),

  // Step 2: field inspection
  inspectionChecks: text("inspection_checks").notNull().default("{}"),
  inspectionNotes: text("inspection_notes").notNull().default(""),
  inspectionBy: text("inspection_by").notNull().default(""),
  inspectionDate: text("inspection_date").notNull().default(""),

  // Step 3: fee
  feeAmount: integer("fee_amount"), // rupees, null until assessed
  feeBreakdown: text("fee_breakdown").notNull().default(""),
  feePaid: integer("fee_paid").notNull().default(0), // 0/1

  // Step 4: decision
  licenceNo: text("licence_no").notNull().default(""),
  decisionNote: text("decision_note").notNull().default(""),
  decidedBy: text("decided_by").notNull().default(""),
  decidedDate: text("decided_date").notNull().default(""),

  createdAt: text("created_at").notNull().default(""),
});

/** Append-only audit trail — every action and status change lands here. */
export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  applicationId: integer("application_id").notNull(),
  at: text("at").notNull(), // ISO timestamp
  actor: text("actor").notNull(),
  actorRole: text("actor_role").notNull(),
  action: text("action").notNull(), // e.g. SUBMITTED | DOCS_VERIFIED | INSPECTION_SUBMITTED | ...
  fromStatus: text("from_status").notNull().default(""),
  toStatus: text("to_status").notNull().default(""),
  note: text("note").notNull().default(""),
  aiAssisted: integer("ai_assisted").notNull().default(0), // 0/1 — an AI draft was accepted
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  nameKn: text("name_kn").notNull(),
  role: text("role").notNull(), // "health_inspector" | "health_officer"
  office: text("office").notNull(), // e.g. "Hampankatta Ward Office"
  officeKn: text("office_kn").notNull(),
});

export type Application = typeof applications.$inferSelect;
export type NewApplication = typeof applications.$inferInsert;
export type Event = typeof events.$inferSelect;
export type User = typeof users.$inferSelect;
