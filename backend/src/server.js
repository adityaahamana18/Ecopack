import 'dotenv/config';
import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { loadEnvironment } from './config/env.js';

async function startServer() {
  const config = loadEnvironment();
  await connectDatabase(config.databasePath);

  const server = app.listen(config.port, () => {
    console.info(`EcoPack API listening on port ${config.port} (${config.nodeEnv}).`);
  });

  let isShuttingDown = false;
  const shutdown = (signal) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.info(`${signal} received; closing the API server.`);

    server.close(async (error) => {
      if (error) {
        console.error('Failed to close the API server cleanly:', error);
        process.exitCode = 1;
      }

      try {
        await disconnectDatabase();
      } catch (disconnectError) {
        console.error('Failed to close the local SQLite database cleanly:', disconnectError);
        process.exitCode = 1;
      }
    });
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((error) => {
  console.error(`EcoPack API startup failed: ${error.message}`);
  process.exitCode = 1;
});
