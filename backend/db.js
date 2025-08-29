// db.js
const { Pool } = require("pg");

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "NIB_PORTAL",
  password: "1234",
  port: 5432, // default Postgres port
});

module.exports = pool