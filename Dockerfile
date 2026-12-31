FROM node:22-alpine
WORKDIR /app
COPY package.json LICENSE README.md server.json ./
COPY bin ./bin
RUN chmod +x ./bin/removesound-mcp.mjs
ENTRYPOINT ["node", "/app/bin/removesound-mcp.mjs"]
