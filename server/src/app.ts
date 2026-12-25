import express from "express";

export const app = express();

app.use(express.json()); // reads JSON request bodies

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", app: "job-hunt-helper"});
});