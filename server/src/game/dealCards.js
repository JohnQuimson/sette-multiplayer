// server/src/game/dealCards.js

function shuffle(deck) {
  return deck
    .map((c) => ({ ...c, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map((c) => ({ suit: c.suit, value: c.value }));
}

function dealCards(game) {
  const numPlayers = game.players.length;

  // determina quante carte per round
  // round 1 → 7 carte, round 2 → 6, ... round 7 → 1, round 8 → 2 ... round 14 → 7
  let round = game.round;
  let cardsPerPlayer;
  if (round <= 7) {
    cardsPerPlayer = 8 - round; // 7,6,5,4,3,2,1
  } else {
    cardsPerPlayer = round - 7 + 1; // 1,2,3,4,5,6,7
  }

  // mescola il mazzo
  const shuffled = shuffle(game.deck.slice());

  // distribuisce le carte
  let cardIndex = 0;
  game.players.forEach((player) => {
    player.hand = shuffled.slice(cardIndex, cardIndex + cardsPerPlayer);
    cardIndex += cardsPerPlayer;
    // reset dichiarazioni e prese
    player.declaration = null;
    player.tricks = 0;
  });

  // briscola: carta successiva del mazzo
  game.briscola = shuffled[cardIndex];
  cardIndex++;

  // aggiorna deck rimanente
  game.deck = shuffled.slice(cardIndex);

  // imposta il turno del primo giocatore (quello dopo il dealer)
  game.turnIndex = (game.dealerIndex + 1) % numPlayers;
  game.phase = 'declaration';

  return game;
}

module.exports = { dealCards };
