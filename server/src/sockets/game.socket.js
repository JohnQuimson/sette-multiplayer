const { createGameState } = require('../game/gameState');
const { dealCards } = require('../game/dealCards');

const games = new Map(); // semplice game manager in memoria

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log('Nuovo socket connesso:', socket.id);

    // ---------------------------
    // JOIN ROOM
    // ---------------------------
    socket.on('join_room', (roomCode) => {
      console.log(`${socket.id} entra nella stanza ${roomCode}`);
      socket.join(roomCode);

      if (!games.has(roomCode)) {
        const game = createGameState([{ id: socket.id }]);
        games.set(roomCode, game);
      } else {
        const game = games.get(roomCode);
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

      io.to(roomCode).emit('game_state', games.get(roomCode));
    });

    // ---------------------------
    // START GAME
    // ---------------------------
    socket.on('start_game', (roomCode) => {
      const game = games.get(roomCode);
      if (!game) return;

      // scegli dealer casuale
      game.dealerIndex = Math.floor(Math.random() * game.players.length);

      dealCards(game); // distribuisce carte e imposta briscola

      // inizia fase dichiarazione
      game.phase = 'declaration';
      game.turnIndex = (game.dealerIndex + 1) % game.players.length; // parte dal giocatore dopo il dealer

      io.to(roomCode).emit('game_state', game);
      console.log(`Partita avviata nella stanza ${roomCode}`);
    });

    // ---------------------------
    // DICHIARAZIONE
    // ---------------------------
    socket.on('declare_tricks', ({ roomCode, tricks }) => {
      const game = games.get(roomCode);
      if (!game || game.phase !== 'declaration') return;

      const player = game.players[game.turnIndex];
      if (!player || player.id !== socket.id) return; // solo il giocatore di turno

      // salva dichiarazione
      player.declaration = tricks;

      // passa al turno successivo
      game.turnIndex = (game.turnIndex + 1) % game.players.length;

      // se il prossimo è il dealer, calcola penitenza
      if (game.turnIndex === game.dealerIndex) {
        const totalDeclared = game.players.reduce(
          (sum, p) => sum + (p.declaration || 0),
          0
        );
        const cardsInRound = game.round;
        const forbidden = cardsInRound - totalDeclared;

        // invia penitenza al dealer
        const dealer = game.players[game.dealerIndex];
        io.to(dealer.id).emit('dealer_penalty', forbidden);
        dealer.forbiddenDeclaration = forbidden;
      }

      // verifica se tutti hanno dichiarato
      const allDeclared = game.players.every((p) => p.declaration !== null);
      if (allDeclared) {
        game.phase = 'play';
        // turno iniziale del gioco: il giocatore dopo il dealer
        game.turnIndex = (game.dealerIndex + 1) % game.players.length;
      }

      io.to(roomCode).emit('game_state', game);
    });

    // ---------------------------
    // DISCONNECT
    // ---------------------------
    socket.on('disconnect', () => {
      console.log('Socket disconnesso:', socket.id);
      // eventualmente rimuovere il giocatore dalle stanze
    });
  });
};
