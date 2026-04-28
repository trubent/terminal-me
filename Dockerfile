FROM node:22-bookworm

WORKDIR /app

RUN apt-get update && apt-get install -y \
    openssh-client \
    python3 \
    make \
    g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json* ./

RUN npm install

COPY . .

RUN chmod +x docker-entrypoint.sh

EXPOSE 2222
EXPOSE 6722

ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["npm", "run", "server"]
