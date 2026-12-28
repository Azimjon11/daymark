import db from "./db.js";
import { config } from "./config.js";
import app from "./app.js";

const server = app.listen(config.port, () => {
  console.log(`Daymark API listening on port ${config.port}.`);
});

function shutdown() {
  server.close((error) => {
    db.close();
    if (error) {
      console.error("API shutdown failed:", error);
      process.exitCode = 1;
    }
  });
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
