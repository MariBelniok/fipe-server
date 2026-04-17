require('dotenv').config();

const { getSecondsUntilEndOfMonth } = require('./timeHelper');
const { getFipeData } = require('./fipeService');

const express = require('express');
const cache = require('./cache'); // Aquele arquivo que criamos antes

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Rota principal de consulta
// curl http://localhost:3000/fipe/v1/cars/marcas/59/modelos/5940/anos/2014-3
app.get('/fipe/v1/:tipoVeiculo/marcas/:marcaId/modelos/:modeloId/anos/:anoId', async (req, res) => {
  const { tipoVeiculo, marcaId, modeloId, anoId } = req.params;
  const cacheKey = `fipe:${marcaId}:${modeloId}:${anoId}`;

  try {
    // 1. Tentar Cache
    const cachedData = await cache.get(cacheKey);
    if (cachedData) return res.json({ source: 'cache', data: cachedData });

    // 2. Tentar API Real
    try {
      const fipeData = await getFipeData(marcaId, modeloId, anoId, tipoVeiculo);
      const ttl = getSecondsUntilEndOfMonth();
      
      await cache.set(cacheKey, fipeData, ttl);
      // Aqui você também salvaria no seu banco (Postgres/Mongo) para resiliência
      
      return res.json({ source: 'api_real', data: fipeData });
      
    } catch (apiError) {
      // 3. FALLBACK: Se a API falhar, aqui você buscaria do seu Banco Próprio
      console.log("Iniciando fallback para o banco de dados...");
      // const fallbackData = await myDb.find(...) 
      
      return res.status(503).json({ error: "API instável e sem dados no fallback ainda." });
    }

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Tentar API Real
app.get('/fipe/:marcaId/:modeloId/:anoId', async (req, res) => {
  const { marcaId, modeloId, anoId } = req.params;
  const cacheKey = `fipe:${marcaId}:${modeloId}:${anoId}`;

  try {
    // 1. Tentar Cache
    const cachedData = await cache.get(cacheKey);
    if (cachedData) return res.json({ source: 'cache', data: cachedData });

    // 2. Tentar API Real
    try {
      const fipeData = await getFipeData(marcaId, modeloId, anoId);
      const ttl = getSecondsUntilEndOfMonth();
      
      await cache.set(cacheKey, fipeData, ttl);
      // Aqui você também salvaria no seu banco (Postgres/Mongo) para resiliência
      
      return res.json({ source: 'api_real', data: fipeData });
      
    } catch (apiError) {
      // 3. FALLBACK: Se a API falhar, aqui você buscaria do seu Banco Próprio
      console.log("Iniciando fallback para o banco de dados...");
      // const fallbackData = await myDb.find(...) 
      
      return res.status(503).json({ error: "API instável e sem dados no fallback ainda." });
    }

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
});