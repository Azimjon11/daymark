import express from "express";
import helmet from "helmet";
import { fileURLToPath } from "node:url";
import db from "./db.js";
import { config } from "./config.js";
import authRoutes from "./routes/authRoutes.js";
import habitRoutes from "./routes/habitRoutes.js";

const app = express();
const frontendDirectory = fileURLToPath(new URL("../../dist", import.meta.url));
app.disable("x-powered-by");
app.set("trust proxy", config.trustProxyHops);
app.use(helmet());
app.use(express.json({ limit: "16kb", strict: true }));

app.use("/api", (request, response, next) => {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
    const origin = request.get("origin");
    if (origin) {
      try {
        if (new URL(origin).origin !== config.appOrigin) {
          return response.status(403).json({ error: "Request origin is not allowed." });
        }
      } catch {
        return response.status(403).json({ error: "Request origin is not allowed." });
      }
    }
  }
  return next();
});

app.get("/api/health", (_request, response) => {
  db.prepare("SELECT 1").get();
  return response.json({ status: "ok" });
});
app.use("/api/auth", authRoutes);
app.use("/api/habits", habitRoutes);

app.use("/api", (_request, response) => {
  response.status(404).json({ error: "API endpoint not found." });
});

if (config.isProduction) {
  app.use(express.static(frontendDirectory));
  app.use((request, response, next) => {
    if (request.method !== "GET") return next();
    return response.sendFile("index.html", { root: frontendDirectory }, (error) => {
      if (error) next(error);
    });
  });
}

app.use((error, _request, response, _next) => {
  if (error?.type === "entity.parse.failed") {
    return response.status(400).json({ error: "Request body must contain valid JSON." });
  }
  if (error?.type === "entity.too.large") {
    return response.status(413).json({ error: "Request body is too large." });
  }

  console.error("Unhandled API request error:", error);
  return response.status(500).json({ error: "An unexpected server error occurred." });
});

export default app;
