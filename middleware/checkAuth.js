import { and, eq, gt } from "drizzle-orm";
import { db } from "../db/index.js";
import { sessions, users } from "../db/schema.js";

function readCookie(req, name) {
  const pair = (req.headers.cookie || "").split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  if (!pair) return null;
  try { return decodeURIComponent(pair.slice(name.length + 1)); } catch { return null; }
}

export async function checkAuth(req, res, next) {
  const sessionId = readCookie(req, "blog_session");
  if (!sessionId) return res.status(401).json({ error: "invalid session" });
  try {
    const [result] = await db.select({ id: users.user_id, username: users.name, email: users.email })
      .from(sessions).innerJoin(users, eq(sessions.user_id, users.user_id))
      .where(and(eq(sessions.session_id, sessionId), gt(sessions.expires_at, new Date()))).limit(1);
    if (!result) return res.status(401).json({ error: "invalid session" });
    req.user = result;
    req.sessionId = sessionId;
    next();
  } catch (error) { next(error); }
}
