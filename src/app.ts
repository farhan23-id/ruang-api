import express from "express";

export const app = express();

app.get("/health", (_req, res) => {
  res.status(200).json({ success: true, data: { status: "ok" } });
});
