FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY app ./app
ENV NODE_ENV=production
EXPOSE 5000
USER node
CMD ["node", "app/src/server.js"]
