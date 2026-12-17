import { getDatabaseStatus } from '../config/database.js';

export function getHealth(_request, response) {
  const database = getDatabaseStatus();
  const isReady = database === 'connected';

  response.status(isReady ? 200 : 503).json({
    status: isReady ? 'ok' : 'not_ready',
    service: 'ecopack-api',
    database,
  });
}
