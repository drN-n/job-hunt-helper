import express from "express";
import { prisma } from "./lib/prisma.js";

export const app = express();

app.use(express.json()); // reads JSON request bodies

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", app: "job-hunt-helper"});
});

app.get("/api/health/db", async (req, res) => {
  const users = await prisma.user.count();
  res.json({ status: "ok", users });
});