// create_user.js
// Run: node create_user.js
// Make sure .env is set (DATABASE_URL or PG_* variables) and backend deps installed.

const bcrypt = require("bcryptjs");
const pool = require("./db"); // adjust path if your pool is elsewhere
require("dotenv").config();

async function createUser(username, password, role = "viewer") {
  if (!username || !password) {
    console.error("Usage: node create_user.js <username> <password> [role]");
    process.exit(1);
  }

  try {
    const hashed = await bcrypt.hash(password, 10);
    // Adjust column names / conflict handling to match your users table
    const sql = `
      INSERT INTO users (username, password, role)
      VALUES ($1, $2, $3)
      ON CONFLICT (username) DO UPDATE SET password = EXCLUDED.password, role = EXCLUDED.role
      RETURNING username, role;
    `;
    const res = await pool.query(sql, [username, hashed, role]);
    console.log("User created/updated:", res.rows[0]);
  } catch (err) {
    console.error("Error creating user:", err);
  } finally {
    await pool.end?.(); // close pool if your pool exposes end()
    process.exit(0);
  }
}

// CLI args
const [, , username, password, role] = process.argv;
createUser(username, password, role || "viewer");
