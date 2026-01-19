const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');

const PORT = 3000;

const server = http.createServer(app);

// socket.io
const io = new Server(server, {
  cors: { origin: '*' }, // per test locale / eventuale client separato
});

// importa socket
require('./sockets/game.socket')(io);

server.listen(PORT, () => {
  console.log('Server avviato su porta', PORT);
});
