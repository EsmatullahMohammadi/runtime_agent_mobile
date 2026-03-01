const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = 3000;

// Allow ALL origins
app.use(cors({
  origin: "*",
  methods: ["GET", "HEAD", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

// Optional: manual headers (extra safe)
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
  res.header("Access-Control-Allow-Headers", "*");
  next();
});

// Serve dist folder as static
app.use("/cdn", express.static(path.join(__dirname, "dist")));

// Direct route for latest.js
app.get("/latest.js", (req, res) => {
  res.sendFile(path.join(__dirname, "dist", "latest.js"));
});

app.listen(PORT, () => {
  console.log(`CDN server running at http://localhost:${PORT}`);
});