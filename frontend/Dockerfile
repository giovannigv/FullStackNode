FROM node:18-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
ARG GRAPHQL_URI=http://localhost:3000/graphql
RUN sed -i "s|http://localhost:3000/graphql|${GRAPHQL_URI}|g" src/environments/environment.prod.ts
RUN npm run build -- --configuration production

FROM nginx:alpine

COPY --from=builder /app/dist/fake-bank-frontend/browser /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
