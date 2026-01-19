// mappa delle partite attive in memoria
const games = new Map();

function createGame(roomCode, dealerIndex) {
  const game = {
    roomCode,
    dealerIndex,
    players: [],
    round: 1,
    phase: 'declaration',
  };
  games.set(roomCode, game);
  return game;
}

function getGame(roomCode) {
  return games.get(roomCode);
}

module.exports = { createGame, getGame };
