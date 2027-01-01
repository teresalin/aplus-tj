FROM node:20-alpine

WORKDIR /app

COPY package.json .
COPY package-lock.json .
RUN npm install

COPY . /app

# The build fixes the timezone; pass --build-arg SCHOOL_TIMEZONE=... to change it.
ARG SCHOOL_TIMEZONE
RUN npm run build

CMD ["npm", "start"]
