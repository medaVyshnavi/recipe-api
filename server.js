const express = require("express");
const db = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

const REQUIRED_FIELDS = ["title", "making_time", "serves", "ingredients", "cost"];

app.use(express.json());

// ---------- helpers ----------

// Response shape used by the spec: cost is returned as a string.
function toPublic(row, { withId = true, withTimestamps = false } = {}) {
  const recipe = {};
  if (withId) recipe.id = row.id;
  recipe.title = row.title;
  recipe.making_time = row.making_time;
  recipe.serves = row.serves;
  recipe.ingredients = row.ingredients;
  recipe.cost = String(row.cost);
  if (withTimestamps) {
    recipe.created_at = row.created_at;
    recipe.updated_at = row.updated_at;
  }
  return recipe;
}

function isBlank(value) {
  return value === undefined || value === null || String(value).trim() === "";
}

const findById = db.prepare("SELECT * FROM recipes WHERE id = ?");

// ---------- routes ----------

// POST /recipes -> create
app.post("/recipes", (req, res) => {
  const body = req.body || {};
  const missing = REQUIRED_FIELDS.filter((field) => isBlank(body[field]));
  if (missing.length > 0) {
    return res.status(200).json({
      message: "Recipe creation failed!",
      required: REQUIRED_FIELDS.join(", "),
    });
  }

  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO recipes (title, making_time, serves, ingredients, cost)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(body.title, body.making_time, body.serves, body.ingredients, Number(body.cost));

  const created = findById.get(lastInsertRowid);
  return res.status(200).json({
    message: "Recipe successfully created!",
    recipe: [toPublic(created, { withTimestamps: true })],
  });
});

// GET /recipes -> list all
app.get("/recipes", (req, res) => {
  const rows = db.prepare("SELECT * FROM recipes ORDER BY id").all();
  return res.status(200).json({ recipes: rows.map((row) => toPublic(row)) });
});

// GET /recipes/:id -> one recipe
app.get("/recipes/:id", (req, res) => {
  const row = findById.get(req.params.id);
  if (!row) return res.status(200).json({ message: "No Recipe found" });
  return res.status(200).json({
    message: "Recipe details by id",
    recipe: [toPublic(row)],
  });
});

// PATCH /recipes/:id -> update the given fields
app.patch("/recipes/:id", (req, res) => {
  const row = findById.get(req.params.id);
  if (!row) return res.status(200).json({ message: "No Recipe found" });

  const body = req.body || {};
  const updated = { ...row };
  for (const field of REQUIRED_FIELDS) {
    if (!isBlank(body[field])) {
      updated[field] = field === "cost" ? Number(body[field]) : body[field];
    }
  }

  db.prepare(
    `UPDATE recipes
     SET title = ?, making_time = ?, serves = ?, ingredients = ?, cost = ?,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`
  ).run(updated.title, updated.making_time, updated.serves, updated.ingredients, updated.cost, row.id);

  return res.status(200).json({
    message: "Recipe successfully updated!",
    recipe: [toPublic(findById.get(row.id), { withId: false })],
  });
});

// DELETE /recipes/:id -> remove
app.delete("/recipes/:id", (req, res) => {
  const { changes } = db.prepare("DELETE FROM recipes WHERE id = ?").run(req.params.id);
  if (changes === 0) return res.status(200).json({ message: "No Recipe found" });
  return res.status(200).json({ message: "Recipe successfully removed!" });
});

// Anything else -> 404
app.use((req, res) => res.status(404).json({ message: "Not Found" }));

// Invalid JSON body on POST -> treat as a failed creation (spec: always 200)
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed" && req.method === "POST" && req.path === "/recipes") {
    return res.status(200).json({
      message: "Recipe creation failed!",
      required: REQUIRED_FIELDS.join(", "),
    });
  }
  return res.status(500).json({ message: "Internal Server Error" });
});

app.listen(PORT, () => console.log(`Recipe API listening on port ${PORT}`));
