FROM node:18-alpine

WORKDIR /app

COPY . .

RUN npm install --force

#Port for Backend APP
EXPOSE 5001
#Port for Socket 
EXPOSE 5004

CMD ["npm", "start"]