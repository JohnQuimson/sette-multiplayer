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
      socket.join(roomCode);

      const game = games.get(roomCode);
      if (!game) {
        // primo giocatore
        const newGame = createGameState([{ id: socket.id, name: socket.id }]);
        games.set(roomCode, newGame);
      } else {
        if (!game.players.find((p) => p.id === socket.id)) {
          game.players.push({
            id: socket.id,
            name: socket.id,
            hand: [], // se il round è già iniziato
            declaration: null,
            tricks: 0,
            points: 0,
          });
          // se la partita è in corso, dai al nuovo giocatore le carte
          if (game.phase === 'play' || game.phase === 'declaration') {
            const index = game.players.length - 1;
            const numCards = game.players[0].hand.length; // stesso numero degli altri
            game.players[index].hand = game.deck.splice(0, numCards);
          }
        }
      }

      io.to(roomCode).emit('game_state', games.get(roomCode));
    });

    // ---------------------------
    // START GAME
    // ---------------------------
    // server/src/sockets/game.socket.js
    socket.on('start_game', (roomCode) => {
      const game = games.get(roomCode);
      if (!game) return;

      dealCards(game); // distribuisce carte
      game.phase = 'declaration'; // inizia dalla dichiarazione
      game.turnIndex = (game.dealerIndex + 1) % game.players.length; // primo a dichiarare

      console.log('Partita avviata, turno di dichiarazione:', game.turnIndex);
      console.log(
        'Giocatori e mani:',
        game.players.map((p) => ({ id: p.id, hand: p.hand }))
      );

      // invia lo stato aggiornato a tutti i client
      io.to(roomCode).emit('game_state', game);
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
    // GIOCA CARTA
    // ---------------------------
    // server/src/sockets/game.socket.js
    socket.on('play_card', ({ roomCode, card }) => {
      const game = games.get(roomCode);
      if (!game) return;

      const player = game.players[game.turnIndex];

      // controlla che sia il turno giusto
      if (player.id !== socket.id) return;

      // rimuovi la carta dalla mano del giocatore
      const cardIndex = player.hand.findIndex(
        (c) => c.suit === card.suit && c.value === card.value
      );
      if (cardIndex === -1) return;
      player.hand.splice(cardIndex, 1);

      // aggiungi la carta al currentTrick
      if (!game.currentTrick) game.currentTrick = [];
      game.currentTrick.push({ playerId: socket.id, card });

      // passa al prossimo giocatore
      game.turnIndex = (game.turnIndex + 1) % game.players.length;

      // se tutti hanno giocato, puoi gestire chi prende la mano e passare al turno successivo
      if (game.currentTrick.length === game.players.length) {
        // TODO: calcola vincitore della mano, aggiorna trick, reset currentTrick
        game.currentTrick = [];
        game.round--; // esempio: decrementa le carte per round successivo
        // imposta turnIndex al vincitore della mano
      }

      // invia stato aggiornato a tutti
      io.to(roomCode).emit('game_state', game);
    });

    // ---------------------------
    // Funzione helper: determina vincitore mano
    // ---------------------------
    function determineTrickWinner(trick, briscola) {
      let winner = trick[0];
      for (let i = 1; i < trick.length; i++) {
        const card = trick[i].card;
        const wCard = winner.card;

        if (card.suit === wCard.suit && card.value > wCard.value) {
          winner = trick[i];
        } else if (
          card.suit === briscola.suit &&
          wCard.suit !== briscola.suit
        ) {
          winner = trick[i];
        }
      }
      return winner.playerId;
    }

    // ---------------------------
    // DISCONNECT
    // ---------------------------
    socket.on('disconnect', () => {
      console.log('Socket disconnesso:', socket.id);
      // eventualmente rimuovere il giocatore dalle stanze
    });
  });
};
