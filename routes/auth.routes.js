import express from "express";
import { randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { sessions, users } from "../db/schema.js";
import { ValidateBody } from "../middleware/validateBody.js";
import { checkAuth } from "../middleware/checkAuth.js";
import { loginSchema, registerSchema } from "../validation-schemas/auth.js";

export const authRouter = express.Router();
const cookieOptions = "Path=/; HttpOnly; SameSite=Lax; Max-Age=604800";

authRouter.post("/register", ValidateBody(registerSchema), async (req, res, next) => {
  try {
    const existing = await db.select({ id: users.user_id }).from(users).where(eq(users.email, req.body.email)).limit(1);
    if (existing.length) return res.status(422).json({ errors: { email: { errors: ["email already in use"] } } });
    const [user] = await db.insert(users).values({ name: req.body.username, email: req.body.email, password: await bcrypt.hash(req.body.password, 12) }).returning({ id: users.user_id });
    res.status(201).json({ message: "register successful, you can now login" });
  } catch (error) { if (error.code === "23505") return res.status(422).json({ errors: { email: { errors: ["email already in use"] } } }); next(error); }
});

authRouter.post("/login", ValidateBody(loginSchema), async (req, res, next) => {
  try {
    const [user] = await db.select().from(users).where(eq(users.email, req.body.email)).limit(1);
    if (!user || !(await bcrypt.compare(req.body.password, user.password))) return res.status(401).json({ error: "invalid email or password" });
    const sessionId = randomBytes(32).toString("hex");
    await db.insert(sessions).values({ session_id: sessionId, user_id: user.user_id, expires_at: new Date(Date.now() + 7 * 86400000) });
    res.setHeader("Set-Cookie", `blog_session=${sessionId}; ${cookieOptions}`);
    res.json({ message: "login successful", data: { user: { id: user.user_id, email: user.email, username: user.name } } });
  } catch (error) { next(error); }
});

authRouter.post("/logout", async (req, res, next) => {
  try {
    const sessionId = (req.headers.cookie || "").split(";").map((part) => part.trim()).find((part) => part.startsWith("blog_session="))?.slice("blog_session=".length);
    if (sessionId) await db.delete(sessions).where(eq(sessions.session_id, sessionId));
    res.setHeader("Set-Cookie", "blog_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0");
    res.json({ message: "logout successful" });
  } catch (error) { next(error); }
});

authRouter.get("/me", checkAuth, (req, res) => res.json({ data: { user: req.user } }));
