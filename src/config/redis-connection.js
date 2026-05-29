const IoRedis = require("ioredis");
const { RD_HOST, RD_PORT } = require("./env");

const connection = new IoRedis({
  host: RD_HOST,
  port: RD_PORT,
  maxRetriesPerRequest: null,
});

module.exports = connection;
