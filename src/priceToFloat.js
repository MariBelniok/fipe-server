function parse(priceString) {
  // Remove "R$", pontos de milhar e troca vírgula por ponto
  // "R$ 110.500,00" -> "110500.00"
  const cleanPrice = priceString
    .replace('R$', '')
    .replace(/\./g, '')
    .replace(',', '.')
    .trim();
  
  return parseFloat(cleanPrice);
}

module.exports = { parse };