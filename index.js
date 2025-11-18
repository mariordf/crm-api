const express = require("express");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors());

app.get("/ping", (req, res) => {
  res.json({ ok: true, msg: "API Node index.js funcionando!" });
});

app.get("/", (req, res) => {
  res.json({ status: "online", version: "index.js" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Rodando em", PORT));
