const Redis = require('ioredis');

// Configuração da conexão
const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  retryStrategy(times) {
    const delay = Math.min(times * 50, 2000);
    return delay; // Tenta reconectar a cada 2 segundos se falhar
  }
});

redis.on('connect', () => console.log('✅ Conectado ao Redis com sucesso!'));
redis.on('error', (err) => console.error('❌ Erro no Redis:', err));

/**
 * Funções Wrapper para o seu padrão Cache-Aside
 */
const cache = {
  // Busca dado e já faz o Parse do JSON (Redis guarda strings)
  async get(key) {
    const data = await redis.get(key);
    return data ? JSON.parse(data) : null;
  },

  // Salva no cache com expiração (TTL em segundos)
  async set(key, value, ttlInSeconds) {
    const stringValue = JSON.stringify(value);
    await redis.setex(key, ttlInSeconds, stringValue);
  }
};

module.exports = cache;