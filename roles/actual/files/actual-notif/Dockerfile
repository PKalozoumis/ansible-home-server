FROM node:24

WORKDIR /app
COPY index.js ./
COPY routes ./routes
COPY package.json ./
COPY mapping.json ./

RUN npm install

CMD ["node", "index.js"]