require('dotenv').config();

const { getSecondsUntilEndOfMonth } = require('./timeHelper');
const { getFipeData } = require('./fipeService');
const { pool, initDb } = require('./database');
const { parse: parseToFloat } = require('./priceToFloat');

const express = require('express');
const cache = require('./cache');

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Conectar ao MongoDB
initDb()

// Rota principal de consulta
// curl http://localhost:3000/fipe/v1/cars/marcas/59/modelos/5940/anos/2014-3
app.get('/fipe/v1/:tipoVeiculo/marcas/:marcaId/modelos/:modeloId/anos/:anoId', async (req, res) => {
  const { tipoVeiculo, marcaId, modeloId, anoId } = req.params;
  const cacheKey = `fipe:${marcaId}:${modeloId}:${anoId}`;

  try {
    // 1. NÍVEL 1: TENTAR REDIS (Cache-Aside)
    const cachedData = await cache.get(cacheKey);
    if (cachedData) {
      console.log(`🎯 REDIS HIT: ${cacheKey}`);
      return res.json({ source: 'redis', data: cachedData });
    }

    console.log(`💨 REDIS MISS: ${cacheKey}`);

    try {
      // 2. NÍVEL 2: TENTAR API EXTERNA (Dados Atuais)
      
      // Salva no Redis e no Postgres em paralelo (Performance)
      const apiData = await getFipeData(marcaId, modeloId, anoId, tipoVeiculo);
      const ttl = getSecondsUntilEndOfMonth();

      const upsertQuery = `
        INSERT INTO fipe_cache (
          cache_key, brand, code_fipe, fuel, fuel_acronym, 
          model, model_year, price, price_label, price_history, reference_month, vehicle_type, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW())
        ON CONFLICT (cache_key) 
        DO UPDATE SET 
          price = EXCLUDED.price,
          price_history = EXCLUDED.price_history,
          reference_month = EXCLUDED.reference_month,
          updated_at = NOW();
      `;

      const values = [
        cacheKey, apiData.brand, apiData.codeFipe, apiData.fuel, apiData.fuelAcronym, 
        apiData.model, apiData.modelYear, parseToFloat(apiData.price), apiData.price, JSON.stringify(apiData.priceHistory), apiData.referenceMonth, apiData.vehicleType
      ];

      await Promise.all([
        cache.set(cacheKey, apiData, ttl),
        pool.query(upsertQuery, values)
      ]);

      return res.json({ source: 'api', data: apiData });

    } catch (apiError) {
      // 3. NÍVEL 3: FALLBACK POSTGRES (Resiliência)
      console.error(`⚠️ API FALHOU: ${apiError.message}. Buscando no Postgres...`);
      
      const selectQuery = 'SELECT * FROM fipe_cache WHERE cache_key = $1';
      const result = await pool.query(selectQuery, [cacheKey]);

      if (result.rows.length > 0) {
        // Como agora as colunas são separadas, o result.rows[0] já é o objeto completo
        return res.json({ 
          source: 'postgres_fallback', 
          data: result.rows[0] 
        });
      }
    }

  } catch (error) {
    console.error('Erro geral:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// get route for postgress get data
// curl http://localhost:3000/fipe/v1/cache
app.get('/fipe/v1/cache', async (req, res) => {
  try {
    const selectQuery = 'SELECT * FROM fipe_cache';
    const result = await pool.query(selectQuery);

    if (result.rows.length > 0) {
      return res.json({ 
        source: 'postgres', 
        data: result.rows[0] 
      });
    }

    return res.status(404).json({ error: 'Dado não encontrado' });
  } catch (error) {
    console.error('Erro ao buscar dados do Postgres:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
});
