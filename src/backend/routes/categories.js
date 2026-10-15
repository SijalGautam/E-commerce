const express = require("express");
const pool = require("../db");

const router = express.Router();

// GET all categories
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
    c.category_id AS c_id,
    c.name       AS c_name,
    p.product_id AS p_id,
    p.name       AS "desc",
    pi.image_url AS path
FROM categories c
JOIN LATERAL (
    SELECT p.product_id, p.name
    FROM products p
    WHERE p.category_id = c.category_id
    ORDER BY p.created_at DESC, p.product_id
    LIMIT 3
) p ON TRUE
JOIN product_images pi
  ON pi.product_id = p.product_id AND pi.is_primary = TRUE
ORDER BY c.category_id, p.product_id;
    `);

    const data = Object.values(
  result.rows.reduce((acc, r) => {
    acc[r.c_id] ??= {
      id: r.c_id,
      name: `Trending ${r.c_name} Right Now`,
      item: [],
    };
    acc[r.c_id].item.push({ id:r.p_id, desc: r.desc, path: r.path });
    return acc;
  }, {})
);



    res.json(data);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to fetch categories",
    });
  }
});


//hya vanda muni ko not made.

// GET one category
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      SELECT *
      FROM categories
      WHERE category_id = $1
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Category not found",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to fetch category",
    });
  }
});

// CREATE category
router.post("/", async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({
        message: "Category name is required",
      });
    }

    const result = await pool.query(
      `
      INSERT INTO categories (name, description)
      VALUES ($1, $2)
      RETURNING *
      `,
      [name, description || null]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);

    if (error.code === "23505") {
      return res.status(409).json({
        message: "Category already exists",
      });
    }

    res.status(500).json({
      message: "Failed to create category",
    });
  }
});

module.exports = router;