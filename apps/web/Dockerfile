FROM node:22-bookworm-slim
WORKDIR /srv
COPY package*.json .
RUN npm ci
COPY . .
ARG NEXT_PUBLIC_SITE_URL
ENV API_URL=http://api:8000
RUN npm run build && chown -R node:node .next
USER node
CMD ["npm","run","start"]
