// server/src/game/dealCards.js

function dealCards(game) {
  // usa direttamente game.deck
  shuffle(game.deck);

  const numPlayers = game.players.length;
  const cardsPerPlayer = 7; // primo turno: 7 carte

  for (let i = 0; i < numPlayers; i++) {
    // prendi le prime cardsPerPlayer carte e assegnale al giocatore
    game.players[i].hand = game.deck.splice(0, cardsPerPlayer);
    console.log(
      `Giocatore ${game.players[i].name} riceve:`,
      game.players[i].hand
    );
  }

  // briscola casuale dal mazzo rimanente
  const randomIndex = Math.floor(Math.random() * game.deck.length);
  game.briscola = game.deck[randomIndex];
  console.log('Briscola:', game.briscola);

  // il mazzo rimane aggiornato nel gameState
  console.log('Carte rimaste nel mazzo:', game.deck.length);
}

// semplice shuffle
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

module.exports = { dealCards };
