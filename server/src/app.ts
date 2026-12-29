import "dotenv/config";
import express from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import helmet from "helmet";
import { prisma } from "./lib/prisma.js";
import { authRouter } from "./routes/auth.js";

export const app = express();
const PgStore = connectPgSimple(session);

app.set("trust proxy", 1); // Render sits behind a proxy
app.use(helmet());
app.use(express.json());

// Block data-changing requests that come from other websites
app.use((req, res, next) => {
  const origin = req.get("origin");
  if (req.method !== "GET" && origin && origin !== process.env.CLIENT_URL) {
    return res.status(403).json({ error: "Forbidden" });
  }
  next();
});

app.use(
  session({
    store: new PgStore({ conString: process.env.DATABASE_URL }),
    secret: process.env.SESSION_SECRET!,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true, // page scripts can't read it
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    },
  })
);

app.use("/api/auth", authRouter);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", app: "job-hunt-helper" });
});

app.get("/api/health/db", async (req, res) => {
  const users = await prisma.user.count();
  res.json({ status: "ok", users });
});