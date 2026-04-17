const axios = require('axios');

async function getFipeData(marca, modelo, ano, tipoVeiculo) {
    try {
        // Nota: Essa API usa IDs numéricos. Para simplificar, 
        // assumimos que você passará os IDs corretos na URL.
        // Ex: /fipe/21/4828/2013-1 (Fiat Palio 2013)
        const apiKey = process.env.FIPE_API_KEY;
        const apiBaseUrl = process.env.FIPE_BASE_URL;
        
        if (!apiKey || !apiBaseUrl) {
            throw new Error(`Variáveis de ambiente ausentes: FIPE_API_KEY=${!!apiKey}, FIPE_BASE_URL=${!!apiBaseUrl}`);
        }
        
        const url = `${apiBaseUrl}/${tipoVeiculo}/brands/${marca}/models/${modelo}/years/${ano}`;
        console.log(`📡 Chamando API FIPE: ${url}`);

        const response = await axios.get(
            url, 
            { 
                timeout: 5000, 
                headers: { 'Authorization': `Bearer ${apiKey}` },
            }
        );
        return response.data;
    } catch (error) {
        console.error("❌ Erro na API FIPE:", error.message);
        throw new Error(`API_INDISPONIVEL: ${error.message}`);
    }
}

module.exports = { getFipeData };