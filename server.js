const express = require("express");
const path    = require("path");
const fs      = require("fs");

const app  = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, "data.json");

function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    const empty = { feedback: [], ratings: [], nextFeedbackId: 1, nextRatingId: 1 };
    fs.writeFileSync(DB_FILE, JSON.stringify(empty, null, 2));
    return empty;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/feedback", (req, res) => {
  const db = readDB();
  res.json([...db.feedback].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

app.post("/api/feedback", (req, res) => {
  const { name, grade, message, category } = req.body;
  if (!name || !grade || !message) return res.status(400).json({ error: "Name, grade, and message are required." });
  const db   = readDB();
  const item = { id: db.nextFeedbackId++, name: name.trim(), grade: grade.trim(), message: message.trim(), category: category ? category.trim() : null, createdAt: new Date().toISOString() };
  db.feedback.push(item);
  writeDB(db);
  res.status(201).json(item);
});

app.get("/api/feedback/stats", (req, res) => {
  const db = readDB();
  const total = db.feedback.length;
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const recentCount  = db.feedback.filter(f => new Date(f.createdAt) >= sevenDaysAgo).length;
  const cats = {};
  db.feedback.forEach(f => { if (f.category) cats[f.category] = (cats[f.category] || 0) + 1; });
  const topCategory = Object.keys(cats).sort((a, b) => cats[b] - cats[a])[0] || null;
  res.json({ total, recentCount, topCategory });
});

app.get("/api/ratings", (req, res) => {
  const db = readDB();
  res.json([...db.ratings].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

app.post("/api/ratings", (req, res) => {
  const { name, grade, score, comment } = req.body;
  const parsedScore = parseInt(score, 10);
  if (!name || !grade || !parsedScore) return res.status(400).json({ error: "Name, grade, and score are required." });
  if (parsedScore < 1 || parsedScore > 5) return res.status(400).json({ error: "Score must be 1–5." });
  const db   = readDB();
  const item = { id: db.nextRatingId++, name: name.trim(), grade: grade.trim(), score: parsedScore, comment: comment ? comment.trim() : null, createdAt: new Date().toISOString() };
  db.ratings.push(item);
  writeDB(db);
  res.status(201).json(item);
});

app.get("/api/ratings/summary", (req, res) => {
  const db    = readDB();
  const total = db.ratings.length;
  if (total === 0) return res.json({ average: 0, total: 0, distribution: {} });
  const average = db.ratings.reduce((acc, r) => acc + r.score, 0) / total;
  const distribution = {};
  db.ratings.forEach(r => { const k = String(r.score); distribution[k] = (distribution[k] || 0) + 1; });
  res.json({ average: Math.round(average * 10) / 10, total, distribution });
});

const pub = path.join(__dirname, "public");

// School page loads first at "/"
app.get("/",              (req, res) => res.sendFile(path.join(pub, "school.html")));
app.get("/school",        (req, res) => res.sendFile(path.join(pub, "school.html")));
app.get("/school.html",   (req, res) => res.sendFile(path.join(pub, "school.html")));

app.get("/signin",        (req, res) => res.sendFile(path.join(pub, "signin.html")));
app.get("/index",         (req, res) => res.sendFile(path.join(pub, "signin.html")));
app.get("/index.html",    (req, res) => res.sendFile(path.join(pub, "signin.html")));

app.get("/home",          (req, res) => res.sendFile(path.join(pub, "home.html")));
app.get("/home.html",     (req, res) => res.sendFile(path.join(pub, "home.html")));
app.get("/add",           (req, res) => res.sendFile(path.join(pub, "add.html")));
app.get("/add.html",      (req, res) => res.sendFile(path.join(pub, "add.html")));
app.get("/rating",        (req, res) => res.sendFile(path.join(pub, "rating.html")));
app.get("/rating.html",   (req, res) => res.sendFile(path.join(pub, "rating.html")));
app.get("/privacy",       (req, res) => res.sendFile(path.join(pub, "privacy.html")));
app.get("/privacy.html",  (req, res) => res.sendFile(path.join(pub, "privacy.html")));
app.get("/about.html",    (req, res) => res.sendFile(path.join(pub, "home.html")));
// This makes school.html the first page people see
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "school.html"));
});
app.listen(PORT, "0.0.0.0", () => console.log(`FeedbackHub running at http://localhost:${PORT}`));