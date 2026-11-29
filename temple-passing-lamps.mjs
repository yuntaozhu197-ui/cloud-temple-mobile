import { randomUUID } from "node:crypto";

const DAY_MS = 86_400_000;
const BEIJING_OFFSET_MS = 8 * 3_600_000;
const WAITING_DAYS = 3;
const RECEIPT_DAYS = 14;
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

const PRESETS = [
  { id: "rest", text: "累了就歇一会儿，山风会替你看灯。" },
  { id: "steady", text: "慢慢走，下一步也会有光。" },
  { id: "gentle", text: "愿今天有人对你温柔，也愿你对自己温柔。" },
  { id: "peace", text: "愿你一路平安，今晚好梦。" },
];
const PRESET_IDS = new Set(PRESETS.map(preset => preset.id));

function beijingDay(timestamp) {
  return Math.floor((timestamp + BEIJING_OFFSET_MS) / DAY_MS);
}

function failure(error, message, status = 409) {
  return { error, message, status };
}

export function createTemplePassingLamps(database, { trialMode = false } = {}) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS temple_passing_lamps (
      id TEXT PRIMARY KEY,
      sender_id TEXT NOT NULL REFERENCES community_users(id),
      request_id TEXT,
      blessing_id TEXT NOT NULL CHECK (blessing_id IN ('rest', 'steady', 'gentle', 'peace')),
      created_day INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      recipient_id TEXT REFERENCES community_users(id),
      lit_day INTEGER,
      lit_at INTEGER,
      flower_at INTEGER,
      UNIQUE (sender_id, created_day),
      UNIQUE (sender_id, request_id),
      UNIQUE (recipient_id, lit_day),
      CHECK (
        (recipient_id IS NULL AND lit_day IS NULL AND lit_at IS NULL AND flower_at IS NULL)
        OR (recipient_id IS NOT NULL AND recipient_id <> sender_id AND lit_day IS NOT NULL AND lit_at IS NOT NULL)
      )
    );
    CREATE UNIQUE INDEX IF NOT EXISTS passing_lamp_one_waiting
      ON temple_passing_lamps(sender_id) WHERE recipient_id IS NULL;
    CREATE INDEX IF NOT EXISTS passing_lamp_queue
      ON temple_passing_lamps(created_day, created_at, id) WHERE recipient_id IS NULL;
    CREATE INDEX IF NOT EXISTS passing_lamp_receipt_age
      ON temple_passing_lamps(lit_day) WHERE recipient_id IS NOT NULL;
  `);
  const receiptColumns = "id, blessing_id AS blessingId, created_at AS createdAt, lit_at AS litAt, flower_at AS flowerAt";
  const query = {
    prune: database.prepare(`DELETE FROM temple_passing_lamps
      WHERE (recipient_id IS NULL AND created_day < ?) OR (recipient_id IS NOT NULL AND lit_day < ?)`),
    sentToday: database.prepare("SELECT blessing_id AS blessingId FROM temple_passing_lamps WHERE sender_id = ? AND created_day = ?"),
    sentRequest: database.prepare("SELECT blessing_id AS blessingId FROM temple_passing_lamps WHERE sender_id = ? AND request_id = ?"),
    waiting: database.prepare("SELECT 1 FROM temple_passing_lamps WHERE sender_id = ? AND recipient_id IS NULL AND created_day >= ?"),
    litToday: database.prepare("SELECT 1 FROM temple_passing_lamps WHERE recipient_id = ? AND lit_day = ?"),
    next: database.prepare(`SELECT id, blessing_id AS blessingId, created_at AS createdAt
      FROM temple_passing_lamps WHERE recipient_id IS NULL AND created_day >= ? AND sender_id <> ?
      ORDER BY created_day, created_at, id LIMIT 1`),
    sent: database.prepare(`SELECT ${receiptColumns} FROM temple_passing_lamps
      WHERE sender_id = ? AND ((recipient_id IS NULL AND created_day >= ?) OR lit_day >= ?)
      ORDER BY created_day DESC LIMIT ${RECEIPT_DAYS}`),
    received: database.prepare(`SELECT ${receiptColumns} FROM temple_passing_lamps
      WHERE recipient_id = ? AND lit_day >= ? ORDER BY lit_day DESC LIMIT ${RECEIPT_DAYS}`),
    lookup: database.prepare(`SELECT recipient_id AS recipientId, flower_at AS flowerAt
      FROM temple_passing_lamps WHERE id = ?`),
    leave: database.prepare(`INSERT INTO temple_passing_lamps (id, sender_id, request_id, blessing_id, created_day, created_at)
      VALUES (?, ?, ?, ?, ?, ?)`),
    light: database.prepare(`UPDATE temple_passing_lamps SET recipient_id = ?, lit_day = ?, lit_at = ?
      WHERE id = ? AND recipient_id IS NULL`),
    flower: database.prepare(`UPDATE temple_passing_lamps SET flower_at = ?
      WHERE id = ? AND recipient_id = ? AND flower_at IS NULL`),
  };

  let prunedDay = null;
  function dates(timestamp) {
    const day = beijingDay(timestamp);
    const queueFrom = day - WAITING_DAYS + 1;
    const receiptsFrom = day - RECEIPT_DAYS + 1;
    if (prunedDay !== day) {
      query.prune.run(queueFrom, receiptsFrom);
      prunedDay = day;
    }
    return { day, queueFrom, receiptsFrom };
  }

  function snapshot(identity, timestamp = Date.now()) {
    const { day, queueFrom, receiptsFrom } = dates(timestamp);
    const canLeave = !query.sentToday.get(identity.id, day) && !query.waiting.get(identity.id, queueFrom);
    const canLight = !query.litToday.get(identity.id, day);
    return {
      day: new Date(day * DAY_MS).toISOString().slice(0, 10),
      presets: PRESETS,
      canLeave,
      canLight,
      offer: (canLight ? query.next.get(queueFrom, identity.id) : null) ?? null,
      sent: query.sent.all(identity.id, queueFrom, receiptsFrom),
      received: query.received.all(identity.id, receiptsFrom),
      trial: { temporaryRecords: trialMode },
    };
  }

  function leave(userId, body, day, queueFrom, timestamp) {
    const { blessingId } = body;
    const requestId = body.requestId?.toLowerCase();
    const savedRequest = requestId && query.sentRequest.get(userId, requestId);
    if (savedRequest) {
      return savedRequest.blessingId === blessingId
        ? null : failure("stale_request", "这次留灯已完成，请重新选择祝福。");
    }

    const today = query.sentToday.get(userId, day);
    if (today) {
      return !requestId && today.blessingId === blessingId
        ? null : failure("daily_leave_limit", "今日已经留过一盏灯。");
    }
    if (query.waiting.get(userId, queueFrom)) return failure("active_lamp", "还有一盏灯在等人点亮。");
    query.leave.run(randomUUID(), userId, requestId ?? null, blessingId, day, timestamp);
    return null;
  }

  function light(userId, lampId, day, queueFrom, timestamp) {
    if (query.lookup.get(lampId)?.recipientId === userId) return null;
    if (query.litToday.get(userId, day)) return failure("daily_light_limit", "今日已经点亮过一盏灯。");
    if (query.next.get(queueFrom, userId)?.id !== lampId) {
      return failure("lamp_unavailable", "这盏灯已点亮或收回，看看下一盏吧。");
    }
    query.light.run(userId, day, timestamp, lampId);
    return null;
  }

  function flower(userId, lampId, timestamp) {
    const lamp = query.lookup.get(lampId);
    if (!lamp || lamp.recipientId !== userId) return failure("flower_unavailable", "点亮这盏灯的寺友可以回送鲜花。");
    if (lamp.flowerAt === null) query.flower.run(timestamp, lampId, userId);
    return null;
  }

  function act(identity, body, timestamp = Date.now()) {
    const action = body?.action;
    if (action === "leave") {
      if (!PRESET_IDS.has(body.blessingId)) return failure("invalid_blessing", "请选择一句寺院祝福。", 400);
      if (body.requestId !== undefined && (typeof body.requestId !== "string" || !UUID.test(body.requestId))) {
        return failure("invalid_request", "请重新打开留灯界面。", 400);
      }
    } else if (action === "light" || action === "flower") {
      if (typeof body.lampId !== "string" || !UUID.test(body.lampId)) return failure("invalid_lamp", "请重新打开留灯界面。", 400);
    } else {
      return failure("invalid_action", "请选择留灯、点灯或回送鲜花。", 400);
    }

    const { day, queueFrom } = dates(timestamp);
    // Check eligibility and assign the oldest available lamp in one write transaction.
    database.exec("BEGIN IMMEDIATE");
    try {
      const result = action === "leave" ? leave(identity.id, body, day, queueFrom, timestamp)
        : action === "light" ? light(identity.id, body.lampId.toLowerCase(), day, queueFrom, timestamp)
          : flower(identity.id, body.lampId.toLowerCase(), timestamp);
      database.exec("COMMIT");
      return result;
    } catch (error) {
      database.exec("ROLLBACK");
      throw error;
    }
  }

  return { snapshot, act };
}
