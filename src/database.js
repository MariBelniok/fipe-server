const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
});

// Função para criar a tabela de fallback se não existir
const initDb = async () => {
  const query = `
    CREATE TABLE IF NOT EXISTS fipe_cache (
      id SERIAL PRIMARY KEY,
      cache_key VARCHAR(255) UNIQUE NOT NULL,
      brand VARCHAR(100),
      code_fipe VARCHAR(20),
      fuel VARCHAR(20),
      fuel_acronym CHAR(1),
      model VARCHAR(255),
      model_year INTEGER,
      price DECIMAL(12, 2),
      price_label VARCHAR(50),
      price_history JSONB,
      reference_month VARCHAR(50),
      vehicle_type INTEGER,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

    let retries = 5;
    while (retries) {
      try {
        await pool.query(query);
        console.log('🐘 Tabela fipe_cache garantida no Postgres');
        break;
      } catch (err) {
        console.log(`⚠️ Aguardando banco de dados... (${retries} tentativas restantes)`);
        retries -= 1;
        await new Promise(res => setTimeout(res, 2000));
      }
    }
};

module.exports = { pool, initDb };
