import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { registerApiRoutes } from "./src/server/routes.ts";
import { VALID_SPA_PATHS } from "./src/shared/siteConfig.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const HOST = "0.0.0.0";

async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=()",
    );
    next();
  });

  app.use(express.json({ limit: "64kb" }));

  registerApiRoutes(app);

  const distDir = path.join(__dirname, "dist");
  const isProduction =
    process.env.NODE_ENV === "production" ||
    (process.env.NODE_ENV !== "development" &&
      fs.existsSync(path.join(distDir, "index.html")));

  if (isProduction) {
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: "1y",
        immutable: true,
        setHeaders: (res, filePath) => {
          if (
            filePath.endsWith(".html") ||
            filePath.endsWith("favicon.ico") ||
            filePath.endsWith("favicon.svg")
          ) {
            res.setHeader("Cache-Control", "no-cache");
          }
        },
      }),
    );
    app.get("/{*splat}", (req, res) => {
      const normalized =
        req.path.length > 1 ? req.path.replace(/\/+$/, "").toLowerCase() : "/";
      const status = VALID_SPA_PATHS.has(normalized) ? 200 : 404;
      res.setHeader("Cache-Control", "no-cache");
      res.status(status).sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(PORT, HOST, () => {
    console.log(
      `SENTINEL AI workbench (${isProduction ? "production" : "development"}) listening on http://${HOST}:${PORT}`,
    );
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}; shutting down SENTINEL AI server...`);
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
