import { createServer } from "node:http";
import { randomBytes, createHash } from "node:crypto";
import { createReadStream, mkdirSync } from "node:fs";
import { stat } from "node:fs/promises";
import { dirname, extname, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createGzip } from "node:zlib";
import { pipeline } from "node:stream/promises";
import { DatabaseSync } from "node:sqlite";
import { createTempleLife } from "./temple-life.mjs";
import { createTempleAdmin } from "./temple-admin.mjs";
import { createTempleAuth } from "./temple-auth.mjs";
import { createTempleLamps } from "./temple-lamps.mjs";
import { createTemplePassingLamps } from "./temple-passing-lamps.mjs";
import { createTempleLanterns } from "./temple-lanterns.mjs";
import { createPondGame } from "./pond-game.mjs";
import { createAbbotQuest } from "./abbot-quest.mjs";
import { ABBOT_ACCESSORY_SLOTS } from "./abbot-accessories.mjs";
import { createPracticeGames } from "./practice-games.mjs";

const COOKIE_NAME = "yunjian_guest";
const SESSION_AGE_MS = 45_000;
const MAX_VISITORS = 128;
const MAX_BODY_BYTES = 16_384;
const ACTIONS = new Set(["idle", "prayer", "bow", "beads", "wood", "meditate"]);
const POSITION_KEYS = ["x", "z", "heading"];
const TEMPLE_BOUNDS = { x: [-71.5, 71.5], z: [-55.5, 55.5] };
const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".wasm": "application/wasm",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
};

function secureRequest(request) {
  return Boolean(request.socket.encrypted) ||
    request.headers["x-forwarded-proto"]?.split(",")[0].trim() === "https";
}

function requestIdentity(request, forceFresh = false) {
  const supplied = !forceFresh && request.headers.cookie?.split(";")
    .map(part => part.trim())
    .find(part => part.startsWith(`${COOKIE_NAME}=`))
    ?.slice(COOKIE_NAME.length + 1);
  const fresh = !supplied || !/^[a-f0-9]{64}$/.test(supplied);
  const secret = fresh ? randomBytes(32).toString("hex") : supplied;
  const id = createHash("sha256").update(secret).digest("hex");
  const first = ["小", "云", "山", "松", "竹", "月", "星", "茶"];
  const last = ["圆", "觉", "安", "宁", "满", "悟", "明", "和"];
  const name = `${first[parseInt(id.slice(0, 2), 16) % first.length]}${last[parseInt(id.slice(2, 4), 16) % last.length]}·${id.slice(4, 7)}`;
  const secure = secureRequest(request) ? "; Secure" : "";
  return {
    id,
    name,
    cookie: fresh
      ? `${COOKIE_NAME}=${secret}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure}`
      : undefined,
  };
}

function sendJson(response, data, status = 200, identity) {
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.setHeader("Cache-Control", "private, no-store, max-age=0");
  response.setHeader("Vary", "Cookie");
  if (identity?.cookie) response.setHeader("Set-Cookie", identity.cookie);
  response.writeHead(status);
  response.end(JSON.stringify(data));
}

function sameOrigin(request, publicOrigin) {
  if (!request.headers.origin) return true;
  try {
    const protocol = secureRequest(request) ? "https:" : "http:";
    const expected = publicOrigin || `${protocol}//${request.headers.host}`;
    return new URL(request.headers.origin).origin === new URL(expected).origin;
  } catch {
    return false;
  }
}

function readJson(request) {
  if (Number(request.headers["content-length"]) > MAX_BODY_BYTES) {
    request.resume();
    return Promise.reject(new Error("oversized"));
  }
  return new Promise((resolveBody, rejectBody) => {
    let size = 0;
    let settled = false;
    const chunks = [];
    request.on("data", chunk => {
      if (settled) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        settled = true;
        chunks.length = 0;
        rejectBody(new Error("oversized"));
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      if (settled) return;
      settled = true;
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          throw new Error("invalid");
        }
        resolveBody(body);
      } catch (error) {
        rejectBody(error);
      }
    });
    request.on("error", rejectBody);
    request.on("aborted", () => rejectBody(new Error("aborted")));
  });
}

function validateUpdate(body) {
  if (Object.hasOwn(body, "floor") && ![1, 2, 3].includes(body.floor)) {
    return { error: "invalid_floor", message: "请选择有效的寺院位置。" };
  }
  for (const key of POSITION_KEYS) {
    const bound = key === "heading" ? Math.PI * 2 : Math.max(70, TEMPLE_BOUNDS[key][1]);
    if (Object.hasOwn(body, key) &&
        (typeof body[key] !== "number" || !Number.isFinite(body[key]) || Math.abs(body[key]) > bound)) {
      return { error: "invalid_position", message: "请在寺庙范围内走动。" };
    }
  }
  if (Object.hasOwn(body, "seat") && body.seat !== null &&
      (!Number.isInteger(body.seat) || body.seat < 0 || body.seat >= 20)) {
    return { error: "invalid_seat", message: "请选择庭院里的蒲团。" };
  }
  if (Object.hasOwn(body, "action") && !ACTIONS.has(body.action)) {
    return { error: "invalid_action", message: "暂不支持这个动作。" };
  }
  if (Object.hasOwn(body, "meditating") && typeof body.meditating !== "boolean") {
    return { error: "invalid_meditation", message: "请重新选择静坐状态。" };
  }
  if (Object.hasOwn(body, "bowSpeed") && ![1, 4].includes(body.bowSpeed)) {
    return { error: "invalid_speed", message: "请选择正常或4倍礼拜速度。" };
  }
  if (Object.hasOwn(body, "leave") && typeof body.leave !== "boolean") {
    return { error: "invalid_leave" };
  }
  return null;
}

function updateVisitor(visitor, body) {
  if ((visitor.floor ?? 1) !== 1) {
    visitor.seat = null;
    visitor.meditating = false;
    visitor.action = "idle";
    visitor.bowSpeed = 1;
  }
  visitor.floor = 1;
  if (Object.hasOwn(body, "seat")) visitor.seat = body.seat;
  if (Object.hasOwn(body, "bowSpeed")) visitor.bowSpeed = body.bowSpeed;
  else if (Object.hasOwn(body, "action") && body.action !== "bow") visitor.bowSpeed = 1;
  for (const key of POSITION_KEYS) {
    if (Object.hasOwn(body, key)) visitor[key] = body[key];
    const bounds = TEMPLE_BOUNDS[key];
    if (bounds) visitor[key] = Math.max(bounds[0], Math.min(bounds[1], visitor[key]));
  }
  if (Object.hasOwn(body, "meditating")) {
    visitor.meditating = body.meditating && visitor.seat !== null;
    visitor.action = visitor.meditating
      ? "meditate"
      : body.action && body.action !== "meditate" ? body.action : "idle";
  } else if (Object.hasOwn(body, "action")) {
    visitor.meditating = body.action === "meditate" && visitor.seat !== null;
    visitor.action = body.action === "meditate" && visitor.seat === null ? "idle" : body.action;
  } else if (Object.hasOwn(body, "seat")) {
    visitor.meditating = false;
    visitor.action = "idle";
  }
}

function openCommunityDatabase(dataDir) {
  let filename = ":memory:";
  if (dataDir !== ":memory:") {
    mkdirSync(dataDir, { recursive: true });
    filename = resolve(dataDir, "temple.sqlite");
  }
  const database = new DatabaseSync(filename);
  database.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS community_users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS friend_requests (
      id TEXT PRIMARY KEY,
      from_id TEXT NOT NULL REFERENCES community_users(id),
      to_id TEXT NOT NULL REFERENCES community_users(id),
      pair_low TEXT NOT NULL,
      pair_high TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at INTEGER NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS pending_friend_pair
      ON friend_requests(pair_low, pair_high) WHERE status = 'pending';
    CREATE INDEX IF NOT EXISTS friend_request_recipient
      ON friend_requests(to_id, status, created_at);
    CREATE INDEX IF NOT EXISTS friend_request_sender
      ON friend_requests(from_id, status, created_at);
    CREATE TABLE IF NOT EXISTS friendships (
      user_low TEXT NOT NULL REFERENCES community_users(id),
      user_high TEXT NOT NULL REFERENCES community_users(id),
      created_at INTEGER NOT NULL,
      PRIMARY KEY (user_low, user_high)
    );
    CREATE INDEX IF NOT EXISTS friendship_high_user ON friendships(user_high);
    CREATE TABLE IF NOT EXISTS greetings (
      id INTEGER PRIMARY KEY,
      from_id TEXT NOT NULL REFERENCES community_users(id),
      to_id TEXT NOT NULL REFERENCES community_users(id),
      text TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS greeting_recipient ON greetings(to_id, created_at);
    CREATE INDEX IF NOT EXISTS greeting_pair ON greetings(from_id, to_id, created_at);
    CREATE TABLE IF NOT EXISTS incense_offerings (
      id INTEGER PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES community_users(id),
      offering_day TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS incense_day ON incense_offerings(offering_day);
    CREATE INDEX IF NOT EXISTS incense_user_day ON incense_offerings(user_id, offering_day);
    CREATE INDEX IF NOT EXISTS incense_user_time ON incense_offerings(user_id, created_at);
  `);
  if (!database.prepare("PRAGMA table_info(incense_offerings)").all().some(column => column.name === "shrine")) {
    database.exec("ALTER TABLE incense_offerings ADD COLUMN shrine TEXT NOT NULL DEFAULT 'rulai'");
  }
  database.exec("CREATE INDEX IF NOT EXISTS incense_shrine_user_time ON incense_offerings(shrine, user_id, created_at)");
  return database;
}

const offeringDayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit",
});

function friendPair(first, second) {
  return first < second ? [first, second] : [second, first];
}

function transaction(database, operation) {
  database.exec("BEGIN IMMEDIATE");
  try {
    const result = operation();
    database.exec("COMMIT");
    return result;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

async function serveFile(request, response, pathname, distDirectory) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    response.writeHead(400).end("Bad request");
    return;
  }
  if (decoded.includes("\\") || decoded.includes("\0") ||
      decoded.split("/").some(part => part === ".." || part.startsWith("."))) {
    response.writeHead(404).end("Not found");
    return;
  }
  const filePath = resolve(distDirectory, `.${decoded === "/" ? "/index.html" : decoded}`);
  if (!filePath.startsWith(`${distDirectory}${sep}`)) {
    response.writeHead(404).end("Not found");
    return;
  }
  let file;
  try {
    file = await stat(filePath);
    if (!file.isFile()) throw new Error("not_file");
  } catch {
    response.writeHead(404).end("Not found");
    return;
  }
  const contentType = CONTENT_TYPES[extname(filePath).toLowerCase()] || "application/octet-stream";
  response.setHeader("Content-Type", contentType);
  response.setHeader("Cache-Control", decoded.startsWith("/assets/")
    ? "public, max-age=31536000, immutable"
    : "no-cache");
  response.setHeader("X-Content-Type-Options", "nosniff");
  const gzip = file.size > 1024 &&
    /\b(?:text|javascript|json|svg|wasm)\b/.test(contentType) &&
    /(?:^|,)\s*gzip\s*(?:,|$|;)/i.test(request.headers["accept-encoding"] || "");
  if (gzip) {
    response.setHeader("Content-Encoding", "gzip");
    response.setHeader("Vary", "Accept-Encoding");
  } else {
    response.setHeader("Content-Length", file.size);
  }
  response.writeHead(200);
  if (request.method === "HEAD") {
    response.end();
    return;
  }
  try {
    const stream = createReadStream(filePath);
    if (gzip) await pipeline(stream, createGzip(), response);
    else await pipeline(stream, response);
  } catch {
    response.destroy();
  }
}

/** One server process owns one shared, short-lived meditation room. */
export function createTempleServer({
  distDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "dist"),
  now = Date.now,
  publicOrigin = process.env.PUBLIC_ORIGIN,
  dataDir = process.env.TEMPLE_DATA_DIR || resolve(dirname(fileURLToPath(import.meta.url)), "data"),
  trialMode = process.env.TEMPLE_TRIAL_MODE === "true",
  adminCredentialHash = process.env.TEMPLE_ADMIN_CREDENTIAL_HASH,
} = {}) {
  const visitors = new Map();
  const staticRoot = resolve(distDirectory);
  const database = openCommunityDatabase(dataDir);
  const life = createTempleLife(database, { trialMode });
  const admin = createTempleAdmin(database, { credentialHash: adminCredentialHash, now, trialMode });
  const lamps = createTempleLamps(database, { trialMode });
  const passingLamps = createTemplePassingLamps(database, { trialMode });
  const lanterns = createTempleLanterns(database);
  const pond = createPondGame(database, { trialMode });
  const abbot = createAbbotQuest(database, { trialMode });
  const practiceGames = createPracticeGames(database, { trialMode });
  const auth = createTempleAuth(database, { now });
  const presenceStreams = new Set();
  const dirtyMotion = new Map();
  let roomDirty = false;
  let presenceClosed = false;
  let lastPresenceExpiry = 0;
  const queries = {
    register: database.prepare("INSERT OR IGNORE INTO community_users (id, name, created_at) VALUES (?, ?, ?)"),
    user: database.prepare("SELECT id, name FROM community_users WHERE id = ?"),
    friend: database.prepare("SELECT 1 FROM friendships WHERE user_low = ? AND user_high = ?"),
    friends: database.prepare(`SELECT u.id, u.name FROM friendships AS f
      JOIN community_users AS u ON u.id = CASE WHEN f.user_low = ? THEN f.user_high ELSE f.user_low END
      WHERE f.user_low = ? OR f.user_high = ? ORDER BY f.created_at DESC`),
    incoming: database.prepare(`SELECT r.id, r.from_id AS fromId, u.name, r.created_at AS createdAt
      FROM friend_requests AS r JOIN community_users AS u ON u.id = r.from_id
      WHERE r.to_id = ? AND r.status = 'pending' ORDER BY r.created_at DESC`),
    outgoing: database.prepare(`SELECT r.id, r.to_id AS toId, u.name, r.created_at AS createdAt
      FROM friend_requests AS r JOIN community_users AS u ON u.id = r.to_id
      WHERE r.from_id = ? AND r.status = 'pending' ORDER BY r.created_at DESC`),
    pendingPair: database.prepare("SELECT id, from_id AS fromId FROM friend_requests WHERE pair_low = ? AND pair_high = ? AND status = 'pending'"),
    request: database.prepare("SELECT id, from_id AS fromId, to_id AS toId, status FROM friend_requests WHERE id = ?"),
    insertRequest: database.prepare("INSERT INTO friend_requests (id, from_id, to_id, pair_low, pair_high, created_at) VALUES (?, ?, ?, ?, ?, ?)"),
    requestStatus: database.prepare("UPDATE friend_requests SET status = ? WHERE id = ?"),
    insertFriend: database.prepare("INSERT OR IGNORE INTO friendships (user_low, user_high, created_at) VALUES (?, ?, ?)"),
    greetings: database.prepare(`SELECT g.id, u.name AS fromName, g.text, g.created_at AS createdAt
      FROM greetings AS g JOIN community_users AS u ON u.id = g.from_id
      WHERE g.to_id = ? ORDER BY g.created_at DESC, g.id DESC LIMIT 30`),
    lastGreeting: database.prepare("SELECT created_at AS createdAt FROM greetings WHERE from_id = ? AND to_id = ? ORDER BY created_at DESC LIMIT 1"),
    insertGreeting: database.prepare("INSERT INTO greetings (from_id, to_id, text, created_at) VALUES (?, ?, ?, ?)"),
    incenseToday: database.prepare("SELECT COUNT(*) AS count FROM incense_offerings WHERE offering_day = ?"),
    incenseTotal: database.prepare("SELECT COUNT(*) AS count FROM incense_offerings"),
    incenseMine: database.prepare("SELECT COUNT(*) AS count FROM incense_offerings WHERE user_id = ? AND offering_day = ?"),
    shrineCounts: database.prepare(`SELECT shrine, COUNT(*) AS total,
      SUM(offering_day = ?) AS today,
      SUM(user_id = ? AND offering_day = ?) AS mineToday FROM incense_offerings GROUP BY shrine`),
    lastIncense: database.prepare("SELECT created_at AS createdAt FROM incense_offerings WHERE user_id = ? AND shrine = ? ORDER BY created_at DESC LIMIT 1"),
    insertIncense: database.prepare("INSERT INTO incense_offerings (user_id, offering_day, created_at, shrine) VALUES (?, ?, ?, ?)"),
  };

  function registerUser(identity, timestamp) {
    queries.register.run(identity.id, identity.name, timestamp);
    identity.name = queries.user.get(identity.id).name;
    const visitor = visitors.get(identity.id);
    if (visitor && visitor.name !== identity.name) { visitor.name = identity.name; roomDirty = true; }
  }

  function incenseCounts(identity, timestamp) {
    const day = offeringDayFormatter.format(new Date(timestamp));
    const shrines = Object.fromEntries(["rulai", "guanyin", "wenshu", "caishen"].map(id => [id, { today: 0, total: 0, mineToday: 0 }]));
    for (const { shrine, ...counts } of queries.shrineCounts.all(day, identity.id, day)) {
      if (Object.hasOwn(shrines, shrine)) shrines[shrine] = counts;
    }
    return {
      today: queries.incenseToday.get(day).count,
      total: queries.incenseTotal.get().count,
      mineToday: queries.incenseMine.get(identity.id, day).count,
      shrines,
    };
  }

  function socialSnapshot(identity, timestamp) {
    expireVisitors(timestamp);
    return {
      self: { id: identity.id, name: identity.name },
      online: [...visitors.values()].filter(visitor => visitor.id !== identity.id)
        .map(visitor => ({ id: visitor.id, name: visitor.name })),
      friends: queries.friends.all(identity.id, identity.id, identity.id)
        .map(friend => ({ ...friend, online: visitors.has(friend.id) })),
      incoming: queries.incoming.all(identity.id),
      outgoing: queries.outgoing.all(identity.id),
      incense: incenseCounts(identity, timestamp),
      greetings: queries.greetings.all(identity.id),
      trial: { temporaryRecords: trialMode },
    };
  }

  function socialAction(identity, body, timestamp) {
    const invalid = (error, message, status = 400) => ({ error, message, status });
    if (body.action === "request" || body.action === "greet") {
      if (typeof body.targetId !== "string" || !/^[a-f0-9]{64}$/.test(body.targetId)) {
        return invalid("invalid_target", "请选择一位同修。");
      }
      if (body.targetId === identity.id) return invalid("self_request", "去和其他同修结缘吧。");
      if (!queries.user.get(body.targetId)) return invalid("user_not_found", "这位同修暂时没有来到寺里。", 404);
      const pair = friendPair(identity.id, body.targetId);
      const alreadyFriends = Boolean(queries.friend.get(...pair));
      if (body.action === "request") {
        if (alreadyFriends) return null;
        const pending = queries.pendingPair.get(...pair);
        if (pending) {
          return pending.fromId === identity.id ? null : invalid("invitation_received", "对方也想与你结缘，请在邀请里回应。", 409);
        }
        if (queries.outgoing.all(identity.id).length >= 32) {
          return invalid("too_many_invitations", "先等一等已有的结缘邀请吧。", 429);
        }
        queries.insertRequest.run(randomBytes(16).toString("hex"), identity.id, body.targetId, ...pair, timestamp);
        return null;
      }
      if (!alreadyFriends) return invalid("not_friends", "彼此结缘后，就可以送上问候。", 403);
      const previous = queries.lastGreeting.get(identity.id, body.targetId);
      if (previous && timestamp - previous.createdAt < 10_000) {
        return invalid("greeting_cooldown", "问候已经送达，稍等片刻再打招呼吧。", 429);
      }
      queries.insertGreeting.run(identity.id, body.targetId, "向你合掌问候，愿你今日心安。", timestamp);
      return null;
    }

    if (!["accept", "decline", "cancel"].includes(body.action)) {
      return invalid("invalid_action", "请选择结缘或问候操作。");
    }
    if (typeof body.requestId !== "string" || !/^[a-f0-9]{32}$/.test(body.requestId)) {
      return invalid("invalid_invitation", "这份邀请没有找到，请刷新后再试。");
    }
    const invitation = queries.request.get(body.requestId);
    if (!invitation) return invalid("invitation_not_found", "这份邀请没有找到，请刷新后再试。", 404);
    const expectedUser = body.action === "cancel" ? invitation.fromId : invitation.toId;
    if (expectedUser !== identity.id) return invalid("not_your_invitation", "请操作发给自己的邀请。", 403);
    const status = { accept: "accepted", decline: "declined", cancel: "canceled" }[body.action];
    if (invitation.status === status) return null;
    if (invitation.status !== "pending") return invalid("invitation_resolved", "这份邀请已经处理过了。", 409);
    transaction(database, () => {
      if (body.action === "accept") queries.insertFriend.run(...friendPair(invitation.fromId, invitation.toId), timestamp);
      queries.requestStatus.run(status, invitation.id);
    });
    return null;
  }

  async function handleCommunity(request, response, pathname, identity) {
    const allowed = pathname === "/api/social" ? ["GET", "POST"] : ["POST"];
    if (!allowed.includes(request.method)) {
      response.setHeader("Allow", allowed.join(", "));
      sendJson(response, { error: "method_not_allowed" }, 405, identity);
      return;
    }
    if (request.method === "POST" && !sameOrigin(request, publicOrigin)) {
      request.resume();
      sendJson(response, { error: "invalid_origin", message: "请在寺庙网页内操作。" }, 403, identity);
      return;
    }
    let body;
    if (request.method === "POST") {
      try {
        body = await readJson(request);
      } catch {
        sendJson(response, { error: "invalid_request", message: "操作没有送达，请再试一次。" }, 400, identity);
        return;
      }
    }
    const timestamp = now();
    registerUser(identity, timestamp);
    if (pathname === "/api/incense") {
      const shrine = body.shrine ?? "rulai";
      if (!["rulai", "guanyin", "wenshu", "caishen"].includes(shrine)) {
        sendJson(response, { error: "invalid_shrine", message: "请选择一处殿堂敬香。" }, 400, identity);
        return;
      }
      const previous = queries.lastIncense.get(identity.id, shrine);
      if (previous && timestamp - previous.createdAt < 5_000) {
        response.setHeader("Retry-After", Math.ceil((5_000 - timestamp + previous.createdAt) / 1000));
        sendJson(response, { error: "incense_cooldown", message: "清香已敬上，静心片刻再来吧。", ...incenseCounts(identity, timestamp) }, 429, identity);
        return;
      }
      queries.insertIncense.run(identity.id, offeringDayFormatter.format(new Date(timestamp)), timestamp, shrine);
      sendJson(response, incenseCounts(identity, timestamp), 200, identity);
      return;
    }
    if (body) {
      const failure = socialAction(identity, body, timestamp);
      if (failure) {
        const { status, ...error } = failure;
        sendJson(response, error, status, identity);
        return;
      }
    }
    sendJson(response, socialSnapshot(identity, timestamp), 200, identity);
  }

  function expireVisitors(timestamp) {
    for (const [id, visitor] of visitors) {
      if (visitor.lastSeen < timestamp - SESSION_AGE_MS) { visitors.delete(id); dirtyMotion.delete(id); roomDirty = true; }
      else if ((visitor.floor ?? 1) !== 1) updateVisitor(visitor, {});
    }
  }

  function snapshot(identity, timestamp) {
    const participants = [...visitors.values()]
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map(({ lastSeen, ...visitor }) => ({ ...visitor, floor: 1 }));
    return {
      selfId: identity.id,
      now: timestamp,
      participants,
      total: participants.length,
      meditatingCount: participants.filter(visitor => visitor.meditating).length,
    };
  }

  function refresh(identity, timestamp) {
    let visitor = visitors.get(identity.id);
    if (!visitor && visitors.size < MAX_VISITORS) {
      const { accessoryId, accessoryIdsBySlot: accessories } = abbot.wornOutfit(identity);
      visitor = {
        id: identity.id,
        name: identity.name,
        floor: 1,
        seat: null,
        x: 0,
        z: 9,
        heading: 0,
        action: "idle",
        accessories,
        accessoryId,
        bowSpeed: 1,
        meditating: false,
        joinedAt: timestamp,
        lastSeen: timestamp,
        at: timestamp,
      };
      visitors.set(identity.id, visitor);
      roomDirty = true;
      markMotion(visitor, timestamp);
    }
    if (visitor) {
      visitor.lastSeen = timestamp;
      admin.recordVisit(identity, timestamp);
      if (visitor.name !== identity.name) { visitor.name = identity.name; roomDirty = true; }
    }
    return visitor;
  }

  function markMotion(visitor, timestamp) {
    visitor.at = Math.max(timestamp, (visitor.at ?? 0) + 1);
    dirtyMotion.set(visitor.id, { id: visitor.id, x: visitor.x, z: visitor.z, heading: visitor.heading, floor: 1, at: visitor.at });
  }

  function writePresence(stream, event, data) {
    const response = stream.response;
    if (response.destroyed || response.writableEnded || response.writableLength > 65_536 || stream.blocked) {
      response.destroy();
      return false;
    }
    if (!response.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)) {
      stream.blocked = true;
      response.once("drain", () => { stream.blocked = false; });
    }
    return true;
  }

  function closePresenceFor(id, reason = "account_changed") {
    for (const stream of [...presenceStreams]) if (stream.identity.id === id) {
      writePresence(stream, "account", { error: reason });
      stream.response.end();
      presenceStreams.delete(stream);
    }
  }

  function flushPresence() {
    if (presenceClosed) return;
    const timestamp = now();
    if (timestamp - lastPresenceExpiry >= 1000) { lastPresenceExpiry = timestamp; expireVisitors(timestamp); }
    const moves = [...dirtyMotion.values()];
    dirtyMotion.clear();
    const changed = roomDirty;
    roomDirty = false;
    for (const stream of presenceStreams) {
      if (moves.length) writePresence(stream, "motion", { now: timestamp, moves });
      if (changed) writePresence(stream, "room", snapshot(stream.identity, timestamp));
    }
  }

  function heartbeatPresence() {
    if (presenceClosed) return;
    const timestamp = now();
    for (const stream of [...presenceStreams]) {
      const current = auth.resolve(stream.request);
      if (!current || current.id !== stream.identity.id) { closePresenceFor(stream.identity.id); continue; }
      const visitor = visitors.get(current.id);
      if (visitor) {
        visitor.lastSeen = timestamp;
        admin.recordVisit(current, timestamp);
      }
      writePresence(stream, "ping", { now: timestamp });
    }
  }

  function openPresence(request, response, identity, url) {
    if (request.method !== "GET") {
      response.setHeader("Allow", "GET");
      sendJson(response, { error: "method_not_allowed" }, 405, identity);
      return;
    }
    if (!sameOrigin(request, publicOrigin)) { sendJson(response, { error: "invalid_origin" }, 403, identity); return; }
    const expectedId = url.searchParams.get("selfId");
    if (expectedId && expectedId !== identity.id) { sendJson(response, { error: "account_changed" }, 409, identity); return; }
    if (presenceClosed || presenceStreams.size >= MAX_VISITORS * 3 || [...presenceStreams].filter(stream => stream.identity.id === identity.id).length >= 3) {
      response.setHeader("Retry-After", "5");
      sendJson(response, { error: "presence_busy", message: "同修连接较多，正在等待重连。" }, 429, identity);
      return;
    }
    const timestamp = now();
    registerUser(identity, timestamp);
    expireVisitors(timestamp);
    if (!refresh(identity, timestamp)) { sendJson(response, { error: "room_full" }, 503, identity); return; }
    response.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "private, no-cache, no-store, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
      "Vary": "Cookie",
    });
    response.flushHeaders();
    const stream = { request, response, identity, blocked: false };
    presenceStreams.add(stream);
    const remove = () => presenceStreams.delete(stream);
    response.once("close", remove);
    response.once("error", remove);
    request.once("aborted", remove);
    response.write("retry: 1500\n\n");
    writePresence(stream, "room", snapshot(identity, timestamp));
  }

  async function handleMove(request, response, identity) {
    if (request.method !== "POST") {
      response.setHeader("Allow", "POST");
      sendJson(response, { error: "method_not_allowed" }, 405, identity);
      return;
    }
    if (!sameOrigin(request, publicOrigin)) { request.resume(); sendJson(response, { error: "invalid_origin" }, 403, identity); return; }
    let body;
    try { body = await readJson(request); }
    catch { sendJson(response, { error: "invalid_request" }, 400, identity); return; }
    if (Object.keys(body).some(key => !["x", "z", "heading", "floor"].includes(key)) ||
        !POSITION_KEYS.every(key => typeof body[key] === "number" && Number.isFinite(body[key])) ||
        body.x < TEMPLE_BOUNDS.x[0] || body.x > TEMPLE_BOUNDS.x[1] || body.z < TEMPLE_BOUNDS.z[0] || body.z > TEMPLE_BOUNDS.z[1] ||
        Math.abs(body.heading) > Math.PI * 2 || (Object.hasOwn(body, "floor") && body.floor !== 1)) {
      sendJson(response, { error: "invalid_position", message: "请在寺庙范围内走动。" }, 400, identity);
      return;
    }
    const timestamp = now();
    registerUser(identity, timestamp);
    expireVisitors(timestamp);
    const visitor = refresh(identity, timestamp);
    if (!visitor) { sendJson(response, { error: "room_full" }, 503, identity); return; }
    for (const key of POSITION_KEYS) visitor[key] = body[key];
    visitor.floor = 1;
    markMotion(visitor, timestamp);
    response.writeHead(204, { "Cache-Control": "private, no-store", "Vary": "Cookie" });
    response.end();
  }

  async function handleRoom(request, response, identity) {
    if (request.method !== "GET" && request.method !== "POST") {
      response.setHeader("Allow", "GET, POST");
      sendJson(response, { error: "method_not_allowed" }, 405, identity);
      return;
    }
    if (request.method === "POST" && !sameOrigin(request, publicOrigin)) {
      request.resume();
      sendJson(response, { error: "invalid_origin", message: "请在寺庙网页内操作。" }, 403, identity);
      return;
    }
    let body;
    if (request.method === "POST") {
      try {
        body = await readJson(request);
      } catch {
        sendJson(response, { error: "invalid_request", message: "操作没有送达，请再试一次。" }, 400, identity);
        return;
      }
      const invalid = validateUpdate(body);
      if (invalid) {
        sendJson(response, invalid, 400, identity);
        return;
      }
    }

    // No asynchronous work separates expiry, reservation and snapshot generation.
    const timestamp = now();
    registerUser(identity, timestamp);
    expireVisitors(timestamp);
    if (body?.leave === true) {
      visitors.delete(identity.id);
      dirtyMotion.delete(identity.id);
      roomDirty = true;
      closePresenceFor(identity.id, "left");
      sendJson(response, snapshot(identity, timestamp), 200, identity);
      return;
    }
    const visitor = refresh(identity, timestamp);
    if (!visitor) {
      sendJson(response, { error: "room_full", message: "庭院来客较多，稍后再来共修吧。" }, 503, identity);
      return;
    }
    if (body) {
      const previousMotion = POSITION_KEYS.map(key => visitor[key]);
      const previousState = JSON.stringify([visitor.name, visitor.seat, visitor.action, visitor.meditating, visitor.bowSpeed]);
      const requestedSeat = Object.hasOwn(body, "seat") ? body.seat : visitor.seat;
      if (body.action === "bow" && requestedSeat === null) {
        sendJson(response, { error: "bow_requires_seat", message: "请先坐稳蒲团，再开始礼拜。" }, 400, identity);
        return;
      }
      const occupied = body.seat !== null && Object.hasOwn(body, "seat") &&
        [...visitors.values()].some(other => other.id !== identity.id && other.seat === body.seat);
      if (occupied) {
        sendJson(response, {
          ...snapshot(identity, timestamp),
          error: "seat_taken",
          message: "这个蒲团刚刚有人坐下，换一个试试吧。",
        }, 409, identity);
        return;
      }
      updateVisitor(visitor, body);
      if (POSITION_KEYS.some((key, index) => visitor[key] !== previousMotion[index])) markMotion(visitor, timestamp);
      if (previousState !== JSON.stringify([visitor.name, visitor.seat, visitor.action, visitor.meditating, visitor.bowSpeed])) roomDirty = true;
    }
    sendJson(response, snapshot(identity, timestamp), 200, identity);
  }

  const server = createServer((request, response) => {
    void (async () => {
      let pathname;
      try {
        pathname = new URL(request.url || "/", "http://localhost").pathname;
      } catch {
        response.writeHead(400).end("Bad request");
        return;
      }
      if (pathname === "/api/admin/session") {
        await admin.handleSession(request, response, readJson, incoming => sameOrigin(incoming, publicOrigin));
        return;
      }
      if (pathname === "/api/admin/dashboard" || pathname === "/api/admin/export") {
        expireVisitors(now());
        await admin.handleApi(request, response, pathname, visitors.size);
        return;
      }
      if (pathname === "/admin" || pathname === "/admin/") {
        if (request.method !== "GET" && request.method !== "HEAD") {
          request.resume();
          response.writeHead(405, { Allow: "GET, HEAD" }).end("Method not allowed");
          return;
        }
        response.setHeader("X-Robots-Tag", "noindex, nofollow");
        response.setHeader("X-Frame-Options", "DENY");
        response.setHeader("Referrer-Policy", "no-referrer");
        await serveFile(request, response, "/index.html", staticRoot);
        return;
      }
      if (pathname === "/api/auth") {
        if (!["GET", "POST"].includes(request.method)) {
          response.setHeader("Allow", "GET, POST");
          sendJson(response, { error: "method_not_allowed" }, 405);
          return;
        }
        if (request.method === "POST" && !sameOrigin(request, publicOrigin)) {
          request.resume();
          sendJson(response, { error: "invalid_origin", message: "请在寺庙网页内操作。" }, 403);
          return;
        }
        const previousIdentity = auth.resolve(request);
        if (request.method === "GET") {
          const site = request.headers["sec-fetch-site"];
          const destination = request.headers["sec-fetch-dest"];
          const openedPage = request.headers["x-temple-open"] === "1" &&
            (!site || site === "same-origin") && (!destination || destination === "empty") &&
            request.headers["sec-fetch-mode"] !== "navigate" && sameOrigin(request, publicOrigin);
          const browser = openedPage || !previousIdentity ? requestIdentity(request) : undefined;
          if (openedPage) admin.recordBrowser(browser, now());
          const session = previousIdentity ? { authenticated: true, user: previousIdentity } : { authenticated: false };
          sendJson(response, session, 200, browser);
          return;
        }
        let body;
        try { body = await readJson(request); }
        catch {
          sendJson(response, { error: "invalid_request", message: "昵称信息未送达，请检查后重试。" }, 400);
          return;
        }
        const result = await auth.act(request, body, requestIdentity(request));
        if (body.action === "enter" && result.identity) admin.recordVisit(result.identity, now());
        if (result.rotateGuest) result.cookies.push(requestIdentity(request, true).cookie);
        if (result.signedOutId) { visitors.delete(result.signedOutId); dirtyMotion.delete(result.signedOutId); roomDirty = true; closePresenceFor(result.signedOutId); }
        if (result.identity && previousIdentity && result.identity.id !== previousIdentity.id) { visitors.delete(previousIdentity.id); dirtyMotion.delete(previousIdentity.id); roomDirty = true; closePresenceFor(previousIdentity.id); }
        if (result.status === 429) response.setHeader("Retry-After", result.body.error === "auth_busy" ? "3" : "900");
        sendJson(response, result.body, result.status, { cookie: result.cookies });
        return;
      }
      const passingLampRequest = pathname === "/api/passing-lamps";
      const requiresAuth = passingLampRequest || ["/api/room", "/api/move", "/api/presence", "/api/social", "/api/incense", "/api/life", "/api/lamps", "/api/lanterns", "/api/pond", "/api/abbot", "/api/practice-games", "/api/cat-game"].includes(pathname);
      const identity = requiresAuth ? auth.resolve(request) : undefined;
      if (requiresAuth && !identity) {
        request.resume();
        sendJson(response, { authenticated: false, error: "authentication_required", message: "请先起个名字，再进入寺庙。" }, 401);
        return;
      }
      if (requiresAuth && Object.hasOwn(request.headers, "x-temple-user") && request.headers["x-temple-user"] !== identity.id) {
        request.resume();
        sendJson(response, { error: "account_changed", message: "当前小和尚已在其他页面变化，请重新进入寺庙。" }, 409);
        return;
      }
      if (pathname === "/api/room") {
        await handleRoom(request, response, identity);
        return;
      }
      if (pathname === "/api/presence") { openPresence(request, response, identity, new URL(request.url, "http://localhost")); return; }
      if (pathname === "/api/move") { await handleMove(request, response, identity); return; }
      if (pathname === "/api/cat-game") {
        if (request.method !== "POST") {
          request.resume();
          response.setHeader("Allow", "POST");
          sendJson(response, { error: "method_not_allowed" }, 405, identity);
          return;
        }
        if (!sameOrigin(request, publicOrigin) || request.headers["sec-fetch-site"] === "cross-site") {
          request.resume();
          sendJson(response, { error: "invalid_origin" }, 403, identity);
          return;
        }
        if (request.headers["content-type"]?.split(";")[0].trim().toLowerCase() !== "application/json") {
          request.resume();
          sendJson(response, { error: "invalid_content_type" }, 415, identity);
          return;
        }
        let body;
        try { body = await readJson(request); }
        catch {
          sendJson(response, { error: "invalid_request" }, 400, identity);
          return;
        }
        const failure = admin.recordCatGame(identity, body, now());
        if (failure) {
          if (failure.retryAfter) response.setHeader("Retry-After", String(failure.retryAfter));
          sendJson(response, { error: failure.error }, failure.status, identity);
          return;
        }
        sendJson(response, { ok: true }, 200, identity);
        return;
      }
      if (passingLampRequest || pathname === "/api/life" || pathname === "/api/lamps" || pathname === "/api/lanterns" || pathname === "/api/pond" || pathname === "/api/abbot" || pathname === "/api/practice-games") {
        const feature = passingLampRequest ? passingLamps : pathname === "/api/lamps" ? lamps : pathname === "/api/lanterns" ? lanterns : pathname === "/api/pond" ? pond : pathname === "/api/abbot" ? abbot : pathname === "/api/practice-games" ? practiceGames : life;
        if (!["GET", "POST"].includes(request.method)) {
          response.setHeader("Allow", "GET, POST");
          sendJson(response, { error: "method_not_allowed" }, 405, identity);
          return;
        }
        if (request.method === "POST" && (!sameOrigin(request, publicOrigin) || (passingLampRequest && request.headers["sec-fetch-site"] === "cross-site"))) {
          request.resume();
          sendJson(response, { error: "invalid_origin", message: "请在寺庙网页内操作。" }, 403, identity);
          return;
        }
        let body;
        if (request.method === "POST") {
          if (passingLampRequest && request.headers["content-type"]?.split(";")[0].trim().toLowerCase() !== "application/json") {
            request.resume();
            sendJson(response, { error: "invalid_content_type", message: "请在留灯界面重新操作。" }, 415, identity);
            return;
          }
          try { body = await readJson(request); }
          catch {
            sendJson(response, { error: "invalid_request", message: "内容未送达，请检查字数后重试。" }, 400, identity);
            return;
          }
        }
        const timestamp = now();
        registerUser(identity, timestamp);
        const failure = body ? feature.act(identity, body, timestamp) : null;
        if (failure) {
          const { status, ...error } = failure;
          sendJson(response, error, status, identity);
          return;
        }
        if (visitors.has(identity.id) && visitors.get(identity.id).name !== identity.name) { visitors.get(identity.id).name = identity.name; roomDirty = true; }
        const featureSnapshot = feature.snapshot(identity, timestamp);
        if (pathname === "/api/abbot") {
          const visitor = visitors.get(identity.id);
          const { equipped: accessoryId, equippedBySlot: accessories } = featureSnapshot.wardrobe;
          if (visitor && (visitor.accessoryId !== accessoryId || ABBOT_ACCESSORY_SLOTS.some(slot => visitor.accessories[slot] !== accessories[slot]))) {
            visitor.accessories = accessories;
            visitor.accessoryId = accessoryId;
            roomDirty = true;
          }
        }
        sendJson(response, featureSnapshot, 200, identity);
        return;
      }
      if (pathname === "/api/social" || pathname === "/api/incense") {
        await handleCommunity(request, response, pathname, identity);
        return;
      }
      if (pathname === "/health" && (request.method === "GET" || request.method === "HEAD")) {
        response.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        response.end(request.method === "HEAD" ? undefined : '{"status":"ok"}');
        return;
      }
      if (request.method !== "GET" && request.method !== "HEAD") {
        request.resume();
        response.writeHead(405, { Allow: "GET, HEAD" }).end("Method not allowed");
        return;
      }
      await serveFile(request, response, pathname, staticRoot);
    })().catch(() => {
      if (response.headersSent) response.destroy();
      else sendJson(response, { error: "server_error", message: "寺门暂时没有打开，请稍后重试。" }, 500);
    });
  });
  server.requestTimeout = 15_000;
  server.headersTimeout = 10_000;
  const socketRequests = new Map();
  server.on("connection", socket => {
    socketRequests.set(socket, 0);
    socket.once("close", () => socketRequests.delete(socket));
  });
  server.on("request", (request, response) => {
    const socket = request.socket;
    socketRequests.set(socket, (socketRequests.get(socket) ?? 0) + 1);
    let finished = false;
    const release = () => {
      if (finished) return;
      finished = true;
      if (!socketRequests.has(socket)) return;
      const active = Math.max(0, (socketRequests.get(socket) ?? 1) - 1);
      socketRequests.set(socket, active);
      if (presenceClosed && active === 0) socket.end();
    };
    response.once("finish", release);
    response.once("close", release);
  });
  const presenceTimer = setInterval(flushPresence, 100);
  const heartbeatTimer = setInterval(heartbeatPresence, 15_000);
  presenceTimer.unref();
  heartbeatTimer.unref();
  const closeServer = server.close.bind(server);
  server.close = callback => {
    presenceClosed = true;
    clearInterval(presenceTimer);
    clearInterval(heartbeatTimer);
    for (const stream of presenceStreams) stream.response.end();
    presenceStreams.clear();
    dirtyMotion.clear();
    const closing = closeServer(callback);
    for (const [socket, active] of socketRequests) if (active === 0) socket.end();
    return closing;
  };
  server.once("close", () => database.close());
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer from 1 to 65535");
  }
  const host = process.env.HOST || "0.0.0.0";
  const server = createTempleServer();
  server.listen(port, host, () => console.log(`云间寺已启动，端口 ${port}`));
  process.once("SIGTERM", () => server.close());
  process.once("SIGINT", () => server.close());
}
