import { getDatabase } from '../config/database.js';

class RevokedToken {
  static async exists({ tokenHash }) {
    const row = getDatabase()
      .prepare('SELECT tokenHash FROM revoked_tokens WHERE tokenHash = ?')
      .get(tokenHash);
    return row ? { _id: row.tokenHash } : null;
  }

  static async updateOne({ tokenHash }, update, options = {}) {
    const database = getDatabase();
    const current = database
      .prepare('SELECT tokenHash FROM revoked_tokens WHERE tokenHash = ?')
      .get(tokenHash);
    if (current) return { acknowledged: true, matchedCount: 1, upsertedCount: 0 };
    if (!options.upsert) return { acknowledged: true, matchedCount: 0, upsertedCount: 0 };

    const expiresAt = update.$setOnInsert?.expiresAt;
    if (!expiresAt) throw new Error('Revoked token expiration is required.');
    database.prepare(`
      INSERT INTO revoked_tokens (tokenHash, expiresAt, createdAt)
      VALUES (?, ?, ?)
    `).run(tokenHash, new Date(expiresAt).toISOString(), new Date().toISOString());
    return { acknowledged: true, matchedCount: 0, upsertedCount: 1 };
  }
}

export default RevokedToken;
