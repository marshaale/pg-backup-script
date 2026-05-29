const { DB_USER, DB_PASSWORD, DB_HOST, DB_NAME, DB_PORT } = require("./env");
const { Client } = require("pg");

const client = new Client({
  user: DB_USER,
  password: DB_PASSWORD,
  host: DB_HOST,
  database: DB_NAME,
  port: DB_PORT,
});

module.exports = client;
