export function loadEnvironment() {
  const port = Number(process.env.PORT || 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }

  const jwtSecret = process.env.JWT_SECRET?.trim();
  if (!jwtSecret || jwtSecret === 'replace_with_a_strong_random_secret' || jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be set to a unique value of at least 32 characters.');
  }

  const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '7d';
  if (!/^\d+[smhd]$/.test(jwtExpiresIn)) {
    throw new Error('JWT_EXPIRES_IN must be a duration such as 30m, 12h, or 7d.');
  }

  return {
    port,
    databasePath: process.env.DATABASE_PATH?.trim() || './data/ecopack.sqlite',
    jwtExpiresIn,
    groqApiKey: process.env.GROQ_API_KEY?.trim() || '',
    groqModel: process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile',
    nodeEnv: process.env.NODE_ENV || 'development',
  };
}
