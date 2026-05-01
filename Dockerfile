FROM node:22-bookworm

WORKDIR /app

RUN apt-get update && apt-get install -y \
    openssh-client \
    openssh-server \
    python3 \
    make \
    g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json* ./

RUN npm install

COPY . .

RUN chmod +x docker-entrypoint.sh

RUN npm run frames

EXPOSE 2222
EXPOSE 6722

ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["npm", "run", "server"]