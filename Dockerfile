# Usa uma versão leve do Node.js
FROM node:20-alpine

# Cria o diretório de trabalho
WORKDIR /usr/src/app

# Copia os arquivos de dependências
COPY package*.json ./

# Instala as dependências
RUN npm install

# Copia o restante do código
COPY . .

# Expõe a porta que o Express usa
EXPOSE 3000

# Comando para rodar a app
CMD ["npm", "run", "start"]
