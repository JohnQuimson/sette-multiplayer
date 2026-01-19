const express = require('express');

const app = express();

// middleware per json
app.use(express.json());

// eventuali route (al momento vuote)
app.get('/', (req, res) => {
  res.send('Server Sette Multiplayer attivo!');
});

module.exports = app;
