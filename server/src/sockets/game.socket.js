const { createGameState } = require('../game/gameState');
const { dealCards } = require('../game/dealCards');

const games = new Map(); // semplice game manager in memoria

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log('Nuovo socket connesso:', socket.id);

    // quando un giocatore entra nella stanza
    socket.on('join_room', (roomCode) => {
      console.log(`${socket.id} entra nella stanza ${roomCode}`);
      socket.join(roomCode);

      // se non esiste ancora il game, lo creo
      if (!games.has(roomCode)) {
        const game = createGameState([{ id: socket.id }]);
        games.set(roomCode, game);
      } else {
        // aggiungo il nuovo giocatore
        const game = games.get(roomCode);
        // controlla se il giocatore non è già presente
        if (!game.players.find((p) => p.id === socket.id)) {
          game.players.push({
            id: socket.id,
            name: socket.id,
            hand: [],
            declaration: null,
            tricks: 0,
            points: 0,
          });
        }
      }

      // invia lo stato aggiornato a tutti i client nella stanza
      io.to(roomCode).emit('game_state', games.get(roomCode));
    });

    // quando il creatore della stanza preme "Start Game"
    socket.on('start_game', (roomCode) => {
      const game = games.get(roomCode);
      if (!game) return;

      dealCards(game); // distribuisce carte e imposta briscola

      // invia lo stato aggiornato a tutti nella stanza
      io.to(roomCode).emit('game_state', game);

      console.log(`Partita avviata nella stanza ${roomCode}`);
    });

    // disconnessione
    socket.on('disconnect', () => {
      console.log('Socket disconnesso:', socket.id);
      // qui puoi eventualmente rimuovere il giocatore dalle stanze
    });
  });
};
