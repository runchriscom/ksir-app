import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { PlanPeriod } from "@/lib/types";

export type OrderStatus = "PENDING" | "PAID" | "FAILED" | "CLOSED";

export interface OrderRecord {
  out_trade_no: string;
  status: OrderStatus;
  amount: string;
  plan_period: PlanPeriod;
  alipay_trade_no: string | null;
  teaser_json: string;
  analysis_result_json: string;
  created_at: string;
  paid_at: string | null;
}

const globalForDb = globalThis as unknown as {
  __ksirDb?: DatabaseSync;
};

function resolveDbPath(): string {
  const configured = process.env.DATABASE_PATH?.trim() || "./data/ksir.db";
  return path.isAbsolute(configured)
    ? configured
    : path.resolve(process.cwd(), configured);
}

export function getDb(): DatabaseSync {
  if (globalForDb.__ksirDb) {
    return globalForDb.__ksirDb;
  }

  const dbPath = resolveDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS orders (
      out_trade_no TEXT PRIMARY KEY,
      status TEXT NOT NULL DEFAULT 'PENDING',
      amount TEXT NOT NULL DEFAULT '1.99',
      plan_period TEXT NOT NULL DEFAULT 'monthly',
      alipay_trade_no TEXT,
      teaser_json TEXT NOT NULL,
      analysis_result_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      paid_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);

    CREATE TABLE IF NOT EXISTS notify_events (
      event_key TEXT PRIMARY KEY,
      notify_id TEXT,
      trade_no TEXT,
      out_trade_no TEXT NOT NULL,
      trade_status TEXT,
      raw_params_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  // Safe idempotent migration for databases created before plan_period column
  try {
    db.exec(
      `ALTER TABLE orders ADD COLUMN plan_period TEXT NOT NULL DEFAULT 'monthly'`
    );
  } catch {
    // Column already exists
  }

  globalForDb.__ksirDb = db;
  return db;
}

export function createOrder(input: {
  outTradeNo: string;
  amount: string;
  planPeriod?: PlanPeriod;
  teaserJson: string;
  analysisResultJson: string;
}): OrderRecord {
  const db = getDb();
  const createdAt = new Date().toISOString();
  const planPeriod: PlanPeriod = input.planPeriod ?? "monthly";
  const stmt = db.prepare(`
    INSERT INTO orders (
      out_trade_no, status, amount, plan_period, alipay_trade_no,
      teaser_json, analysis_result_json, created_at, paid_at
    ) VALUES (?, 'PENDING', ?, ?, NULL, ?, ?, ?, NULL)
  `);
  stmt.run(
    input.outTradeNo,
    input.amount,
    planPeriod,
    input.teaserJson,
    input.analysisResultJson,
    createdAt
  );
  return {
    out_trade_no: input.outTradeNo,
    status: "PENDING",
    amount: input.amount,
    plan_period: planPeriod,
    alipay_trade_no: null,
    teaser_json: input.teaserJson,
    analysis_result_json: input.analysisResultJson,
    created_at: createdAt,
    paid_at: null,
  };
}

export function getOrderByOutTradeNo(outTradeNo: string): OrderRecord | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT out_trade_no, status, amount, COALESCE(plan_period, 'monthly') AS plan_period, alipay_trade_no, teaser_json, analysis_result_json, created_at, paid_at
       FROM orders WHERE out_trade_no = ? LIMIT 1`
    )
    .get(outTradeNo) as unknown as OrderRecord | undefined;
  return row ?? null;
}

export function updateOrderPlanPeriod(
  outTradeNo: string,
  planPeriod: PlanPeriod
): void {
  const db = getDb();
  db.prepare(
    `UPDATE orders SET plan_period = ? WHERE out_trade_no = ?`
  ).run(planPeriod, outTradeNo);
}

export function markOrderPaid(
  outTradeNo: string,
  alipayTradeNo?: string | null
): OrderRecord | null {
  const db = getDb();
  const existing = getOrderByOutTradeNo(outTradeNo);
  if (!existing) return null;
  if (existing.status === "PAID") return existing;

  const paidAt = new Date().toISOString();
  db.prepare(
    `UPDATE orders
     SET status = 'PAID',
         alipay_trade_no = COALESCE(?, alipay_trade_no),
         paid_at = COALESCE(paid_at, ?)
     WHERE out_trade_no = ?`
  ).run(alipayTradeNo ?? null, paidAt, outTradeNo);

  return getOrderByOutTradeNo(outTradeNo);
}

export function markOrderClosed(outTradeNo: string): OrderRecord | null {
  const db = getDb();
  const existing = getOrderByOutTradeNo(outTradeNo);
  if (!existing) return null;
  if (existing.status === "PAID") return existing;

  db.prepare(
    `UPDATE orders SET status = 'CLOSED' WHERE out_trade_no = ? AND status != 'PAID'`
  ).run(outTradeNo);
  return getOrderByOutTradeNo(outTradeNo);
}

export function recordNotifyEventOnce(input: {
  notifyId?: string;
  tradeNo?: string;
  outTradeNo: string;
  tradeStatus?: string;
  rawParams: Record<string, string>;
}): boolean {
  const db = getDb();
  const eventKey =
    input.notifyId?.trim() ||
    `${input.outTradeNo}:${input.tradeNo || ""}:${input.tradeStatus || ""}`;

  const existing = db
    .prepare(`SELECT event_key FROM notify_events WHERE event_key = ? LIMIT 1`)
    .get(eventKey);

  if (existing) return false;

  db.prepare(
    `INSERT INTO notify_events (
      event_key, notify_id, trade_no, out_trade_no, trade_status, raw_params_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    eventKey,
    input.notifyId ?? null,
    input.tradeNo ?? null,
    input.outTradeNo,
    input.tradeStatus ?? null,
    JSON.stringify(input.rawParams),
    new Date().toISOString()
  );
  return true;
}
