import express from "express";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import app from "./app.js";
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), "../dist");
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get("*", (_q, res) => res.sendFile(path.join(dist, "index.html")));
}
app.listen(process.env.PORT || 3001, () => console.log("keyframe api on", process.env.PORT || 3001));
