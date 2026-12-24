require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mediaRoutes = require("./routes/media.routes");
const errorHandler = require("./middleware/errorHandler");
const dbConnect = require("./utils/db");

const logger = require("./utils/logger");
const redisClient = require("./utils/redis");
const { connectToRabbitMQ, consumeEvent } = require("./utils/rabbitmq");

const {handlePostDeleted} = require('./eventHandlers/media-event-handlers')
const app = express();
const PORT = process.env.PORT || 3003;

dbConnect();

app.use(express.json());
app.use(helmet());
app.use(cors());

// Request logging middlewar
app.use((req, res, next) => {
  logger.info(`Received ${req.method} request to ${req.url}`);

  if (req.body && Object.keys(req.body).length > 0) {
    const sanitizedBody = { ...req.body };
    if (sanitizedBody.password) sanitizedBody.password = "[REDACTED]";
    logger.info("Request body", sanitizedBody);
  }

  next();
});

//implement ip based rate limiting for sensitive endpoints

app.use("/api/media", mediaRoutes);

app.use(errorHandler);

async function startServer() {
  try {
    await connectToRabbitMQ();

    //consume all the events

    await consumeEvent('post.deleted', handlePostDeleted)
    //server running

    app.listen(PORT, () => {
      logger.success(`Media service running on port ${PORT}`);
      console.log(`Media service running on port ${PORT}`);
    });
  } catch (err) {
    logger.error("Error while starting server", err);
    process.exit(1);
  }
}
startServer();


//unhandled promise rejection

process.on("unhandledRejection", (reason, promise) => {
  logger.error("Unhandled Rejection at", promise, "reason", reason);
});
