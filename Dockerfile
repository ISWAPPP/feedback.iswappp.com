# Use Node.js Alpine for a smaller image
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package.json and package-lock.json
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy the rest of the application
COPY . .

# Ensure data directory exists and has correct permissions
RUN mkdir -p data && chmod 777 data

# Expose the application port
EXPOSE 3000

# Set environment variables
ENV PORT=3000
ENV NODE_ENV=production

# Start the application
CMD ["node", "index.js"]
