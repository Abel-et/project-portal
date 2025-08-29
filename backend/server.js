// server.js
const express = require("express");
const cors = require("cors");
const pool = require("./db"); // your pg pool module
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || "change_this_to_a_strong_secret";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "8h";

// --- AUTH HELPERS ---
function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function verifyToken(req, res, next) {
  const auth = req.headers.authorization || "";
  const m = auth.match(/^Bearer (.+)$/);
  if (!m) return res.status(401).json({ error: "Missing token" });

  const token = m[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    // payload should include at least { username, role, iat, exp }
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

// allow one or more roles
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !req.user.role) return res.status(403).json({ error: "No role provided" });
    const role = String(req.user.role).toLowerCase();
    const ok = allowedRoles.map(r => String(r).toLowerCase()).includes(role);
    if (!ok) return res.status(403).json({ error: "Insufficient role" });
    next();
  };
}

// ------------------
// AUTH endpoints
// ------------------
// POST /api/auth/login
// expects { username, password }
app.post("/api/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: "username & password required" });

    const result = await pool.query("SELECT username, password, role FROM users WHERE username=$1", [username]);
    if (!result.rows.length) return res.status(401).json({ error: "Invalid credentials" });

    const user = result.rows[0];
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: "Invalid credentials" });

    const token = signToken({ username: user.username, role: user.role || "viewer" });
    res.json({ token, username: user.username, role: user.role || "viewer" });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Login failed" });
  }
});

// Optional: endpoint to get current user info from token
app.get("/api/auth/me", verifyToken, (req, res) => {
  res.json({ username: req.user.username, role: req.user.role });
});

// ------------------------
// CREATE project (full) - editors only
// ------------------------
app.post("/api/projects", verifyToken, requireRole("editor"), async (req, res) => {
  const client = await pool.connect();
  try {
    const {
      projectName,
      createdby,
      projectDescription,
      ipAddress,
      status,
      deployments = [],
      connectivity = [],
      maintenance = [],
    } = req.body;

    await client.query("BEGIN");

    const statusEnum = (status || "active").toString().toLowerCase();
    const projRes = await client.query(
      `INSERT INTO project (pro_name, created_by, ip_address, status, pro_description)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING project_id`,
      [projectName, createdby, ipAddress, statusEnum, projectDescription]
    );
    const projectId = projRes.rows[0].project_id;

    // deployments
    for (const d of deployments) {
      if (!d || !d.version) continue;
      let serverId = null;
      if (d.server && d.server.trim()) {
        const s1 = await client.query("SELECT server_id FROM server WHERE server_name=$1", [d.server.trim()]);
        if (s1.rows.length) serverId = s1.rows[0].server_id;
        else {
          const s2 = await client.query("INSERT INTO server (server_name) VALUES ($1) RETURNING server_id", [d.server.trim()]);
          serverId = s2.rows[0].server_id;
        }
      }
      await client.query(
        `INSERT INTO deployment (version, deployment_date, server_id, filepath, project_id)
         VALUES ($1, $2, $3, $4, $5)`,
        [d.version || null, d.date || null, serverId, d.filePath || null, projectId]
      );
    }

    // connectivity
    for (const c of connectivity) {
      if (!c) continue;
      const conStatus = c.status ? "active" : "inactive";
      const portInt = c.port ? parseInt(c.port, 10) : null;
      await client.query(
        `INSERT INTO connectivity (protocol, port, source_ip, destination_ip, con_status, project_id)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          c.protocol || null,
          Number.isFinite(portInt) ? portInt : null,
          c.sourceIp || null,
          c.destinationIp || null,
          conStatus,
          projectId,
        ]
      );
    }

    // maintenance
    for (const m of maintenance) {
      if (!m) continue;
      const action = [m.description, m.solution].filter(Boolean).join(" | ") || null;
      await client.query(
        `INSERT INTO maintenance (maintenance_date, cause, action, performed_by, project_id)
         VALUES ($1, $2, $3, $4, $5)`,
        [m.date || null, m.cause || null, action, m.performedBy || null, projectId]
      );
    }

    await client.query("COMMIT");
    res.json({ message: "✅ Project and related data saved", project_id: projectId });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ Insert TX Error:", err);
    res.status(500).json({ error: "Failed to save project and related data" });
  } finally {
    client.release();
  }
});
// DELETE /api/projects/:id
// Editors only
app.delete("/api/projects/:id", verifyToken, requireRole("editor"), async (req, res) => {
  const client = await pool.connect();
  const { id } = req.params;
  try {
    await client.query("BEGIN");

    // Optional: check project exists
    const check = await client.query("SELECT project_id FROM project WHERE project_id = $1", [id]);
    if (!check.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Project not found" });
    }

    // delete child rows first (maintain referential integrity)
    await client.query("DELETE FROM deployment WHERE project_id = $1", [id]);
    await client.query("DELETE FROM connectivity WHERE project_id = $1", [id]);
    await client.query("DELETE FROM maintenance WHERE project_id = $1", [id]);

    // finally delete project
    await client.query("DELETE FROM project WHERE project_id = $1", [id]);

    await client.query("COMMIT");
    res.json({ message: "Project and related records deleted" });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Project delete error:", err);
    res.status(500).json({ error: "Failed to delete project" });
  } finally {
    client.release();
  }
});

// ------------------------
// LIST projects (simple) - requires auth (viewer or editor)
// ------------------------
app.get("/api/projects", verifyToken, async (_req, res) => {
  try {
    const r = await pool.query(
      "SELECT project_id, pro_name, created_by, ip_address, status, pro_description FROM project ORDER BY project_id DESC"
    );
    res.json(r.rows);
  } catch (err) {
    console.error("❌ Fetch Error:", err);
    res.status(500).json({ error: "Failed to fetch projects" });
  }
});

// ------------------------
// GET project details (with children) - requires auth
// ------------------------
app.get("/api/projects/:id/details", verifyToken, async (req, res) => {
  const { id } = req.params;
  try {
    const project = await pool.query(
      "SELECT project_id, pro_name, created_by, ip_address, status, pro_description FROM project WHERE project_id=$1",
      [id]
    );
    if (!project.rows.length) return res.status(404).json({ error: "Project not found" });

    const deployments = await pool.query(
      `SELECT d.deployment_id, d.version, d.deployment_date, d.filepath,
              s.server_name
       FROM deployment d
       LEFT JOIN server s ON s.server_id = d.server_id
       WHERE d.project_id=$1
       ORDER BY d.deployment_id DESC`,
      [id]
    );

    const connectivity = await pool.query(
      `SELECT protocol, port, source_ip, destination_ip, con_status
       FROM connectivity
       WHERE project_id=$1`,
      [id]
    );

    const maintenance = await pool.query(
      `SELECT maintenance_id, maintenance_date, cause, action, performed_by
       FROM maintenance
       WHERE project_id=$1
       ORDER BY maintenance_date DESC`,
      [id]
    );

    res.json({
      project: project.rows[0],
      deployments: deployments.rows,
      connectivity: connectivity.rows,
      maintenance: maintenance.rows,
    });
  } catch (err) {
    console.error("❌ Details Error:", err);
    res.status(500).json({ error: "Failed to fetch project details" });
  }
});

// Replace children for a project in a single transaction - editors only
app.post("/api/projects/:id/children", verifyToken, requireRole("editor"), async (req, res) => {
  const client = await pool.connect();
  const { id } = req.params;
  const { deployments = [], connectivity = [], maintenance = [] } = req.body;

  try {
    await client.query("BEGIN");

    await client.query("DELETE FROM deployment WHERE project_id = $1", [id]);
    await client.query("DELETE FROM connectivity WHERE project_id = $1", [id]);
    await client.query("DELETE FROM maintenance WHERE project_id = $1", [id]);

    for (const d of deployments) {
      let serverId = null;
      if (d.server && d.server.trim()) {
        const s1 = await client.query("SELECT server_id FROM server WHERE server_name=$1", [d.server.trim()]);
        if (s1.rows.length) serverId = s1.rows[0].server_id;
        else {
          const s2 = await client.query("INSERT INTO server (server_name) VALUES ($1) RETURNING server_id", [d.server.trim()]);
          serverId = s2.rows[0].server_id;
        }
      }
      await client.query(
        `INSERT INTO deployment (version, deployment_date, server_id, filepath, project_id)
         VALUES ($1, $2, $3, $4, $5)`,
        [d.version || null, d.date || null, serverId, d.filePath || null, id]
      );
    }

    for (const c of connectivity) {
      const portInt = c.port ? parseInt(c.port, 10) : null;
      const conStatus = c.status ? "active" : "inactive";
      await client.query(
        `INSERT INTO connectivity (protocol, port, source_ip, destination_ip, con_status, project_id)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [c.protocol || null, Number.isFinite(portInt) ? portInt : null, c.sourceIp || null, c.destinationIp || null, conStatus, id]
      );
    }

    for (const m of maintenance) {
      const action = [m.description, m.solution].filter(Boolean).join(" | ") || null;
      await client.query(
        `INSERT INTO maintenance (maintenance_date, cause, action, performed_by, project_id)
         VALUES ($1, $2, $3, $4, $5)`,
        [m.date || null, m.cause || null, action, m.performedBy || null, id]
      );
    }

    await client.query("COMMIT");
    res.json({ message: "Child records replaced" });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Child replace error:", err);
    res.status(500).json({ error: "Failed to replace children" });
  } finally {
    client.release();
  }
});

// Update a project - editors only
app.put("/api/projects/:id", verifyToken, requireRole("editor"), async (req, res) => {
  try {
    const { id } = req.params;
    const { pro_name, created_by, pro_description, ip_address, status } = req.body;
    const result = await pool.query(
      `UPDATE project SET pro_name=$1, created_by=$2, pro_description=$3, ip_address=$4, status=$5
       WHERE project_id=$6 RETURNING *`,
      [pro_name, created_by, pro_description, ip_address, status, id]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Project not found" });
    res.json({ message: "Project updated", project: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update project" });
  }
});
// POST /api/auth/register
// Public: creates a viewer account only (role forced to 'viewer')
app.post("/api/auth/register", async (req, res) => {
  try {
    const { username, password, full_name, department } = req.body;
    if (!username || !password) return res.status(400).json({ error: "username & password required" });

    const userExists = await pool.query("SELECT 1 FROM users WHERE username = $1", [username]);
    if (userExists.rows.length) return res.status(409).json({ error: "Username already exists" });

    if (password.length < 6) return res.status(400).json({ error: "Password must be at least 6 characters" });

    const hashed = await bcrypt.hash(password, 10);
    const role = "viewer"; // enforce viewer only on signup

    const insert = await pool.query(
      `INSERT INTO users (username, password, role, full_name, department)
       VALUES ($1, $2, $3, $4, $5) RETURNING username, role, full_name, department`,
      [username, hashed, role, full_name || null, department || null]
    );

    res.status(201).json({ message: "Account created", user: insert.rows[0] });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ error: "Registration failed" });
  }
});

// GET /api/auth/me
// returns the authoritative user record from DB
app.get("/api/auth/me", verifyToken, async (req, res) => {
  try {
    const username = req.user?.username;
    if (!username) return res.status(401).json({ error: "Invalid token" });

    const r = await pool.query(
      `SELECT username, role, full_name, department, created_at
       FROM users WHERE username = $1`,
      [username]
    );
    if (!r.rows.length) return res.status(404).json({ error: "User not found" });

    res.json(r.rows[0]);
  } catch (err) {
    console.error("Auth me error:", err);
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

// PUT /api/auth/me
// Update profile (full_name, department), optional password change
app.put("/api/auth/me", verifyToken, async (req, res) => {
  try {
    const username = req.user?.username;
    if (!username) return res.status(401).json({ error: "Invalid token" });

    const { full_name, department, password } = req.body;
    // build update dynamically
    const updates = [];
    const values = [];
    let idx = 1;

    if (full_name !== undefined) {
      updates.push(`full_name = $${idx++}`);
      values.push(full_name || null);
    }
    if (department !== undefined) {
      updates.push(`department = $${idx++}`);
      values.push(department || null);
    }
    if (password) {
      if (password.length < 6) return res.status(400).json({ error: "Password too short" });
      const hashed = await bcrypt.hash(password, 10);
      updates.push(`password = $${idx++}`);
      values.push(hashed);
    }

    if (updates.length === 0) {
      // nothing to update, return current record
      const r = await pool.query(`SELECT username, role, full_name, department FROM users WHERE username=$1`, [username]);
      return res.json(r.rows[0]);
    }

    values.push(username); // where param
    const sql = `UPDATE users SET ${updates.join(", ")} WHERE username=$${idx} RETURNING username, role, full_name, department`;
    const r = await pool.query(sql, values);
    res.json({ message: "Profile updated", user: r.rows[0] });
  } catch (err) {
    console.error("Update profile error:", err);
    res.status(500).json({ error: "Failed to update profile" });
  }
});


// search endpoint - requires auth
app.get("/api/projects/search", verifyToken, async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    if (!q) return res.json([]);
    const sql = `SELECT project_id, pro_name, pro_description, status
                 FROM project
                 WHERE pro_name ILIKE $1
                 ORDER BY project_id DESC
                 LIMIT 10`;
    const values = [`%${q}%`];
    const r = await pool.query(sql, values);
    res.json(r.rows);
  } catch (err) {
    console.error("Search error:", err);
    res.status(500).json({ error: "Search failed" });
  }
});// GET /api/maintenance/search?q=term
// Protected route — requires a valid JWT (uses verifyToken)
app.get("/api/maintenance/search", verifyToken, async (req, res) => {
  try {
    const qRaw = (req.query.q || "").trim();
    if (!qRaw) return res.json([]); // empty query -> empty results

    // Protect against extremely long queries
    const q = qRaw.length > 200 ? qRaw.slice(0, 200) : qRaw;

    const sql = `
      SELECT
        m.maintenance_id,
        m.maintenance_date,
        m.cause,
        m.action,
        m.performed_by,
        p.project_id,
        p.pro_name
      FROM maintenance m
      JOIN project p ON p.project_id = m.project_id
      WHERE
        (m.cause ILIKE $1 OR m.performed_by ILIKE $1 OR m.action ILIKE $1)
      ORDER BY m.maintenance_date DESC
      LIMIT 200
    `;
    const values = [`%${q}%`];
    const r = await pool.query(sql, values);

    const results = r.rows.map((row) => {
      const action = row.action || "";
      const parts = action ? action.split(" | ") : [];
      return {
        maintenance_id: row.maintenance_id,
        maintenance_date: row.maintenance_date,
        cause: row.cause,
        performed_by: row.performed_by,
        action: action,
        description: parts[0] ? parts[0].trim() : "",
        solution: parts[1] ? parts[1].trim() : "",
        project_id: row.project_id,
        project_name: row.pro_name,
      };
    });

    res.json(results);
  } catch (err) {
    console.error("Maintenance search error:", err);
    res.status(500).json({ error: "Failed to search maintenance records" });
  }
});



app.listen(process.env.PORT || 5000, () => console.log("🚀 Server running on http://localhost:5000"));
