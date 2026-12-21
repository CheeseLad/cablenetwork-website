# Use the official Node.js Alpine runtime as a base image
FROM node:26-alpine

# Set the working directory in the container
WORKDIR /app

# Copy package.json and package-lock.json to the working directory
COPY package*.json ./

# Install production dependencies reproducibly
RUN npm ci --omit=dev

# Copy the rest of the application code to the working directory
COPY --chown=node:node . .

ENV NODE_ENV=production

USER node

EXPOSE 5000

# Run node directly so SIGTERM/SIGINT reach the process
CMD ["node", "server.js"]