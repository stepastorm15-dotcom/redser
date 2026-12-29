export interface Env {
  DB: D1Database;
  SESSION_SECRET: string;
}

type UserRow = {
  id: string;
  display_name: string;
  username: string;
  avatar_url: string | null;
  password_hash: string;
  searchable_by_name: number;
  searchable_by_phone: number;
  created_at: string;
};

const corsHeaders = {
  "access-control-allow-origin": "https://stepastorm15-dotcom.github.io",
  "access-control-allow-methods": "GET,POST,PATCH,OPTIONS",
  "access-control-allow-headers": "authorization,content-type",
  "access-control-max-age": "86400",
  "vary": "Origin",
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });

const fail = (status: number, error: string) => json({ error }, status);

function b64url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function fromB64url(value: string): Uint8Array {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  return Uint8Array.from(atob(padded), c => c.charCodeAt(0));
}
async function hmac(secret: string, value: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
}
async function issueToken(userId: string, secret: string): Promise<string> {
  const header = b64url(new TextEncoder().encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const payload = b64url(new TextEncoder().encode(JSON.stringify({ sub: userId, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7 })));
  const input = header + "." + payload;
  return input + "." + b64url(await hmac(secret, input));
}
async function authenticatedUser(request: Request, env: Env): Promise<string | null> {
  try {
    const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token || !env.SESSION_SECRET || env.SESSION_SECRET.length < 32) return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const input = parts[0] + "." + parts[1];
    const expected = await hmac(env.SESSION_SECRET, input);
    const actual = fromB64url(parts[2]);
    if (actual.length !== expected.length || !actual.every((v, i) => v === expected[i])) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromB64url(parts[1])));
    if (typeof payload.sub !== "string" || typeof payload.exp !== "number" ||
        payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload.sub;
  } catch { return null; }
}
async function passwordHash(password: string, salt?: Uint8Array): Promise<string> {
  const actualSalt = salt ?? crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const saltBuffer = new Uint8Array(actualSalt).buffer as ArrayBuffer;
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: saltBuffer, iterations: 310000, hash: "SHA-256" }, key, 256);
  return b64url(actualSalt) + "." + b64url(new Uint8Array(bits));
}
async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [saltPart, expectedPart] = stored.split(".");
  if (!saltPart || !expectedPart) return false;
  const calculated = await passwordHash(password, fromB64url(saltPart));
  const actual = calculated.split(".")[1];
  if (actual.length !== expectedPart.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual.charCodeAt(i) ^ expectedPart.charCodeAt(i);
  return diff === 0;
}
function publicProfile(row: Pick<UserRow, "id" | "display_name" | "username" | "avatar_url">) {
  return { id: row.id, displayName: row.display_name, username: row.username, avatarUrl: row.avatar_url };
}
async function bodyObject(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const value = await request.json();
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch { return null; }
}
async function opaqueKey(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return b64url(new Uint8Array(digest));
}
async function consumeRateLimit(env: Env, key: string, limit: number): Promise<boolean> {
  const bucket = Math.floor(Date.now() / 60000);
  await env.DB.prepare(
    "INSERT INTO api_rate_limits (rate_key, bucket, request_count) VALUES (?, ?, 1) ON CONFLICT(rate_key, bucket) DO UPDATE SET request_count = request_count + 1"
  ).bind(key, bucket).run();
  const row = await env.DB.prepare("SELECT request_count FROM api_rate_limits WHERE rate_key = ? AND bucket = ?")
    .bind(key, bucket).first<{ request_count: number }>();
  if (bucket % 60 === 0) {
    await env.DB.prepare("DELETE FROM api_rate_limits WHERE bucket < ?").bind(bucket - 1440).run();
  }
  return (row?.request_count ?? limit + 1) <= limit;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders});
    }
    if (url.pathname === "/health" && request.method === "GET") return json({ status: "ok" });
    if (!env.DB || !env.SESSION_SECRET || env.SESSION_SECRET.length < 32) return fail(503, "Сервер не настроен.");

    const clientIp = request.headers.get("cf-connecting-ip") ?? "unknown";
    if ((url.pathname === "/v1/register" || url.pathname === "/v1/login") &&
        !(await consumeRateLimit(env, "auth:" + await opaqueKey(clientIp), url.pathname === "/v1/register" ? 5 : 10))) {
      return fail(429, "Слишком много попыток. Попробуйте позже.");
    }

    if (url.pathname === "/v1/register" && request.method === "POST") {
      const body = await bodyObject(request);
      const username = typeof body?.username === "string" ? body.username.trim().toLowerCase() : "";
      const displayName = typeof body?.displayName === "string" ? body.displayName.trim() : "";
      const password = typeof body?.password === "string" ? body.password : "";
      if (!/^[a-z0-9_]{3,24}$/.test(username)) return fail(400, "Имя пользователя: 3–24 символа, латинские буквы, цифры или _.");
      if (displayName.length < 1 || displayName.length > 40) return fail(400, "Имя должно содержать от 1 до 40 символов.");
      if (password.length < 10 || password.length > 128) return fail(400, "Пароль должен содержать от 10 до 128 символов.");
      const exists = await env.DB.prepare("SELECT id FROM users WHERE username = ?").bind(username).first();
      if (exists) return fail(409, "Это имя пользователя уже занято.");
      const id = crypto.randomUUID();
      const hash = await passwordHash(password);
      try {
        await env.DB.prepare("INSERT INTO users (id, display_name, username, password_hash) VALUES (?, ?, ?, ?)").bind(id, displayName, username, hash).run();
      } catch {
        return fail(409, "Не удалось создать аккаунт. Возможно, имя уже занято.");
      }
      return json({ token: await issueToken(id, env.SESSION_SECRET), user: { id, displayName, username, avatarUrl: null } }, 201);
    }

    if (url.pathname === "/v1/login" && request.method === "POST") {
      const body = await bodyObject(request);
      const username = typeof body?.username === "string" ? body.username.trim().toLowerCase() : "";
      const password = typeof body?.password === "string" ? body.password : "";
      const user = await env.DB.prepare("SELECT * FROM users WHERE username = ?").bind(username).first<UserRow>();
      if (!user || !(await verifyPassword(password, user.password_hash))) return fail(401, "Неверное имя пользователя или пароль.");
      return json({ token: await issueToken(user.id, env.SESSION_SECRET), user: publicProfile(user) });
    }

    const userId = await authenticatedUser(request, env);
    if (!userId) return fail(401, "Требуется войти в аккаунт.");

    if (url.pathname === "/v1/me" && request.method === "GET") {
      const user = await env.DB.prepare("SELECT id, display_name, username, avatar_url FROM users WHERE id = ?").bind(userId).first<UserRow>();
      return user ? json({ user: publicProfile(user) }) : fail(404, "Аккаунт не найден.");
    }

    if (url.pathname === "/v1/users/search" && request.method === "GET") {
      if (!(await consumeRateLimit(env, "search:" + userId, 30))) return fail(429, "Слишком много поисковых запросов. Попробуйте через минуту.");
      const q = (url.searchParams.get("q") ?? "").trim();
      if (q.length < 2 || q.length > 80) return fail(400, "Поисковый запрос должен содержать от 2 до 80 символов.");
      const matches = await env.DB.prepare(
        "SELECT id, display_name, username, avatar_url FROM users WHERE id <> ? AND searchable_by_name = 1 AND (display_name LIKE ? ESCAPE '\\' OR username LIKE ? ESCAPE '\\') ORDER BY display_name COLLATE NOCASE LIMIT 20"
      ).bind(userId, "%" + q.replace(/[\\%_]/g, "\\$&") + "%", "%" + q.replace(/[\\%_]/g, "\\$&") + "%").all();
      return json({ users: (matches.results ?? []).map((row: any) => publicProfile(row)) });
    }

    if (url.pathname === "/v1/me" && request.method === "PATCH") {
      const body = await bodyObject(request);
      const displayName = typeof body?.displayName === "string" ? body.displayName.trim() : "";
      if (displayName.length < 1 || displayName.length > 40) return fail(400, "Имя должно содержать от 1 до 40 символов.");
      const result = await env.DB.prepare("UPDATE users SET display_name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
        .bind(displayName, userId).run();
      if (!result.meta.changes) return fail(404, "Аккаунт не найден.");
      return json({ displayName });
    }

    if (url.pathname === "/v1/chats" && request.method === "GET") {
      const chats = await env.DB.prepare(
        "SELECT c.id, c.user_a, c.user_b, c.updated_at, u.id AS other_id, u.display_name AS other_display_name, u.username AS other_username, u.avatar_url AS other_avatar_url, m.body AS last_message, m.created_at AS last_message_at, (SELECT COUNT(*) FROM messages unread WHERE unread.conversation_id = c.id AND unread.sender_id <> ? AND unread.rowid > COALESCE((SELECT last_read_rowid FROM conversation_reads cr WHERE cr.conversation_id = c.id AND cr.user_id = ?), 0)) AS unread_count FROM conversations c JOIN users u ON u.id = CASE WHEN c.user_a = ? THEN c.user_b ELSE c.user_a END LEFT JOIN messages m ON m.id = (SELECT m2.id FROM messages m2 WHERE m2.conversation_id = c.id ORDER BY m2.created_at DESC, m2.id DESC LIMIT 1) WHERE c.user_a = ? OR c.user_b = ? ORDER BY COALESCE(m.created_at, c.updated_at) DESC LIMIT 100"
      ).bind(userId, userId, userId, userId, userId).all();
      return json({ chats: (chats.results ?? []).map((row: any) => ({
        id: row.id,
        user: { id: row.other_id, displayName: row.other_display_name, username: row.other_username, avatarUrl: row.other_avatar_url },
        lastMessage: row.last_message ?? null,
        lastMessageAt: row.last_message_at ?? null,
        unreadCount: Number(row.unread_count ?? 0)
      })) });
    }

    if (url.pathname === "/v1/chats" && request.method === "POST") {
      const body = await bodyObject(request);
      const otherUserId = typeof body?.userId === "string" ? body.userId : "";
      if (!otherUserId || otherUserId === userId || otherUserId.length > 64) return fail(400, "Укажите другого пользователя.");
      const other = await env.DB.prepare("SELECT id FROM users WHERE id = ?").bind(otherUserId).first();
      if (!other) return fail(404, "Пользователь не найден.");
      const [userA, userB] = [userId, otherUserId].sort();
      const conversationId = await opaqueKey(userA + ":" + userB);
      await env.DB.prepare(
        "INSERT INTO conversations (id, user_a, user_b) VALUES (?, ?, ?) ON CONFLICT(user_a, user_b) DO NOTHING"
      ).bind(conversationId, userA, userB).run();
      const conversation = await env.DB.prepare("SELECT id FROM conversations WHERE user_a = ? AND user_b = ?")
        .bind(userA, userB).first<{ id: string }>();
      return json({ chatId: conversation?.id ?? conversationId }, 201);
    }

    const readMatch = url.pathname.match(/^\/v1\/chats\/([A-Za-z0-9_-]{20,64})\/read$/);
    if (readMatch && request.method === "POST") {
      const chatId = readMatch[1];
      const member = await env.DB.prepare("SELECT id FROM conversations WHERE id = ? AND (user_a = ? OR user_b = ?)")
        .bind(chatId, userId, userId).first();
      if (!member) return fail(404, "Чат не найден.");
      const latest = await env.DB.prepare("SELECT COALESCE(MAX(rowid), 0) AS last_read_rowid FROM messages WHERE conversation_id = ?")
        .bind(chatId).first<{ last_read_rowid: number }>();
      await env.DB.prepare("INSERT INTO conversation_reads (conversation_id, user_id, last_read_at, last_read_rowid) VALUES (?, ?, CURRENT_TIMESTAMP, ?) ON CONFLICT(conversation_id, user_id) DO UPDATE SET last_read_at = CURRENT_TIMESTAMP, last_read_rowid = MAX(conversation_reads.last_read_rowid, excluded.last_read_rowid)")
        .bind(chatId, userId, latest?.last_read_rowid ?? 0).run();
      return json({ ok: true });
    }

    const messagesMatch = url.pathname.match(/^\/v1\/chats\/([A-Za-z0-9_-]{20,64})\/messages$/);
    if (messagesMatch && request.method === "GET") {
      const chatId = messagesMatch[1];
      const member = await env.DB.prepare("SELECT id FROM conversations WHERE id = ? AND (user_a = ? OR user_b = ?)")
        .bind(chatId, userId, userId).first();
      if (!member) return fail(404, "Чат не найден.");
      const before = url.searchParams.get("before");
      const beforeId = url.searchParams.get("beforeId");
      const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 50) || 50, 1), 100);
      // Use a stable (created_at, id) cursor so messages sharing the same
      // timestamp are not skipped when the client loads older pages.
      const rows = before && beforeId
        ? await env.DB.prepare("SELECT id, sender_id, body, created_at FROM messages WHERE conversation_id = ? AND (created_at < ? OR (created_at = ? AND id < ?)) ORDER BY created_at DESC, id DESC LIMIT ?")
            .bind(chatId, before, before, beforeId, limit + 1).all()
        : before
          ? await env.DB.prepare("SELECT id, sender_id, body, created_at FROM messages WHERE conversation_id = ? AND created_at < ? ORDER BY created_at DESC, id DESC LIMIT ?")
              .bind(chatId, before, limit + 1).all()
          : await env.DB.prepare("SELECT id, sender_id, body, created_at FROM messages WHERE conversation_id = ? ORDER BY created_at DESC, id DESC LIMIT ?")
              .bind(chatId, limit + 1).all();
      const page = rows.results ?? [];
      const hasMore = page.length > limit;
      const messages = page.slice(0, limit).reverse();
      const oldest = messages[0] as { id: string; created_at: string } | undefined;
      return json({
        messages,
        hasMore,
        nextCursor: hasMore && oldest ? { before: oldest.created_at, beforeId: oldest.id } : null,
      });
    }

    if (messagesMatch && request.method === "POST") {
      const chatId = messagesMatch[1];
      const body = await bodyObject(request);
      const message = typeof body?.body === "string" ? body.body.trim() : "";
      const clientMessageId = typeof body?.clientMessageId === "string" ? body.clientMessageId.trim() : "";
      if (!message || message.length > 4000) return fail(400, "Сообщение должно содержать от 1 до 4000 символов.");
      if (!/^[A-Za-z0-9_-]{16,64}$/.test(clientMessageId)) return fail(400, "Некорректный идентификатор сообщения.");
      const member = await env.DB.prepare("SELECT id FROM conversations WHERE id = ? AND (user_a = ? OR user_b = ?)")
        .bind(chatId, userId, userId).first();
      if (!member) return fail(404, "Чат не найден.");
      if (!(await consumeRateLimit(env, "message:" + userId, 60))) {
        return fail(429, "Слишком много сообщений. Попробуйте через минуту.");
      }
      const messageId = crypto.randomUUID();
      await env.DB.batch([
        env.DB.prepare("INSERT OR IGNORE INTO messages (id, conversation_id, sender_id, body, client_message_id) VALUES (?, ?, ?, ?, ?)")
          .bind(messageId, chatId, userId, message, clientMessageId),
        env.DB.prepare("UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(chatId)
      ]);
      const saved = await env.DB.prepare("SELECT id, sender_id, body, created_at FROM messages WHERE conversation_id = ? AND sender_id = ? AND client_message_id = ?")
        .bind(chatId, userId, clientMessageId).first();
      if (!saved) return fail(500, "Не удалось сохранить сообщение.");
      return json({ message: saved }, 200);
    }

    if (url.pathname === "/v1/me/discovery" && request.method === "PATCH") {
      const body = await bodyObject(request);
      if (typeof body?.searchableByName !== "boolean") return fail(400, "Укажите searchableByName.");
      await env.DB.prepare("UPDATE users SET searchable_by_name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
        .bind(body.searchableByName ? 1 : 0, userId).run();
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    return fail(404, "Маршрут не найден.");
  },
};
