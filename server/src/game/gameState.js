// server/src/game/gameState.js

// genera mazzo carte francesi
function generateDeck() {
  const suits = ['♠', '♥', '♦', '♣'];
  const values = [
    'A',
    '2',
    '3',
    '4',
    '5',
    '6',
    '7',
    '8',
    '9',
    '10',
    'J',
    'Q',
    'K',
  ];
  const deck = [];
  for (let suit of suits) {
    for (let value of values) {
      deck.push({ suit, value });
    }
  }
  return deck;
}

// crea lo stato iniziale della partita
const createGameState = (players = [], mode = 'online') => {
  const game = {
    players: players.map((p) => ({
      id: p.id,
      name: p.name || p.id,
      hand: [],
      declaration: null,
      tricks: 0,
      points: 0,
    })),
    dealerIndex: Math.floor(Math.random() * players.length),
    round: 7, // primo turno: 7 carte
    phase: 'declaration', // inizia con fase dichiarazione
    briscola: null,
    turnIndex: 0,
    mode,
    playersCount: players.length,
    deck: generateDeck(),

    currentTrick: [], // <--- aggiungi questa riga
  };

  return game;
};

module.exports = { createGameState };
