import { Router, type Request } from "express";
import "express-session";
import bcrypt from "bcryptjs";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

// Tells TypeScript what we store in a session
declare module "express-session" {
  interface SessionData {
    userId: number;
  }
}

export const authRouter = Router();

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });

const credentials = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8).max(72),
});

// Creates a fresh session ID at login, then remembers the user
function startSession(req: Request, userId: number) {
  return new Promise<void>((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error);
      req.session.userId = userId;
      resolve();
    });
  });
}

authRouter.post("/register", limiter, async (req, res) => {
  const input = credentials.safeParse(req.body);
  if (!input.success) {
    return res.status(400).json({ error: "Enter a valid email and a password of 8 to 72 characters" });
  }

  const { email, password } = input.data;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return res.status(409).json({ error: "Email is already registered" });

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({ data: { email, passwordHash } });

  await startSession(req, user.id);
  res.status(201).json({ id: user.id, email: user.email });
});

authRouter.post("/login", limiter, async (req, res) => {
  const input = credentials.safeParse(req.body);
  const user = input.success
    ? await prisma.user.findUnique({ where: { email: input.data.email } })
    : null;

  const valid =
    input.success && user !== null &&
    (await bcrypt.compare(input.data.password, user.passwordHash));

  if (!user || !valid) return res.status(401).json({ error: "Wrong email or password" });

  await startSession(req, user.id);
  res.json({ id: user.id, email: user.email });
});

authRouter.post("/logout", (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie("connect.sid");
    res.status(204).end();
  });
});

authRouter.get("/me", async (req, res) => {
  const { userId } = req.session;
  if (!userId) return res.status(401).json({ error: "Not logged in" });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true }, // never send the password hash
  });
  if (!user) return res.status(401).json({ error: "Not logged in" });

  res.json(user);
});