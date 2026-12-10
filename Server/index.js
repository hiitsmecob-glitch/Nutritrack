
import express from "express";
import cors from "cors";
import { pool } from "./db.js";

const app = express();

const NAME_EXTENSIONS = ["Jr.", "Sr.", "II", "III", "IV", "V"];

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173"
}));

app.use(express.json());

// Test API
app.get("/", (req, res) => {
  res.send("NutriTrack API is running!");
});

// GET all children
app.get("/api/children", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        c.child_record_id,
        c.child_id,
        c.barangay_id,
        b.barangay_name,
        c.first_name,
        c.middle_name,
        c.last_name,
        c.name_extension,
        c.birth_date,
        c.sex,
        c.address,
        c.created_at
      FROM child c
      LEFT JOIN barangay b
        ON c.barangay_id = b.barangay_id
      ORDER BY c.created_at DESC
    `);

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to fetch children."
    });
  }
});

// GET child by ID
app.get("/api/children/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT *
       FROM child
       WHERE child_record_id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Child not found."
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to fetch child."
    });
  }
});

// Test Supabase database connection
app.get("/api/test-db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.json({
      message: "Database connected successfully!",
      time: result.rows[0].now
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Database connection failed."
    });
  }
});

// POST - Add new child
app.post("/api/children", async (req, res) => {
  try {
    const {
      barangay_id,
      first_name,
      middle_name,
      last_name,
      name_extension,
      birth_date,
      sex,
      address
    } = req.body;

    if (
      !barangay_id ||
      !first_name ||
      !last_name ||
      !birth_date ||
      !sex ||
      !address
    ) {
      return res.status(400).json({
        message: "Please provide all required fields."
      });
    }

    if (
      name_extension &&
      !NAME_EXTENSIONS.includes(name_extension)
    ) {
      return res.status(400).json({
        message: "Invalid name extension."
      });
    }

    const result = await pool.query(
      `INSERT INTO child (
        barangay_id,
        first_name,
        middle_name,
        last_name,
        name_extension,
        birth_date,
        sex,
        address
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [
        barangay_id,
        first_name,
        middle_name || null,
        last_name,
        name_extension || null,
        birth_date,
        sex,
        address
      ]
    );

    res.status(201).json({
      message: "Child added successfully!",
      child: result.rows[0]
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to add child."
    });
  }
});

// PUT - Update child
app.put("/api/children/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const {
      barangay_id,
      first_name,
      middle_name,
      last_name,
      name_extension,
      birth_date,
      sex,
      address
    } = req.body;

    if (
      !barangay_id ||
      !first_name ||
      !last_name ||
      !birth_date ||
      !sex ||
      !address
    ) {
      return res.status(400).json({
        message: "Please provide all required fields."
      });
    }

    if (
      name_extension &&
      !NAME_EXTENSIONS.includes(name_extension)
    ) {
      return res.status(400).json({
        message: "Invalid name extension."
      });
    }

    const result = await pool.query(
      `UPDATE child
       SET barangay_id = $1,
           first_name = $2,
           middle_name = $3,
           last_name = $4,
           name_extension = $5,
           birth_date = $6,
           sex = $7,
           address = $8
       WHERE child_record_id = $9
       RETURNING *`,
      [
        barangay_id,
        first_name,
        middle_name || null,
        last_name,
        name_extension || null,
        birth_date,
        sex,
        address,
        id
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Child not found."
      });
    }

    res.json({
      message: "Child updated successfully!",
      child: result.rows[0]
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to update child."
    });
  }
});

// DELETE - Delete child
app.delete("/api/children/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `DELETE FROM child
       WHERE child_record_id = $1
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Child not found."
      });
    }

    res.json({
      message: "Child deleted successfully!",
      child: result.rows[0]
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to delete child."
    });
  }
});

// GET all barangays
app.get("/api/barangays", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM barangay ORDER BY barangay_name ASC"
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to fetch barangays."
    });
  }
});

// Start server locally; export app for Vercel
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

export default app;
