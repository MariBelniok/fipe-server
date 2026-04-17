function getSecondsUntilEndOfMonth() {
  const now = new Date();
  
  // Cria uma data para o primeiro dia do PRÓXIMO mês, à meia-noite (00:00:00)
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0);
  
  // Subtrai 1 milissegundo para chegar ao 23:59:59.999 do último dia do mês atual
  const endOfMonth = new Date(nextMonth.getTime() - 1);

  const diffInMilliseconds = endOfMonth.getTime() - now.getTime();
  
  // Converte para segundos (o Redis usa segundos no SETEX)
  return Math.floor(diffInMilliseconds / 1000);
}

module.exports = { getSecondsUntilEndOfMonth };