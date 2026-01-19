<template>
  <div>
    <h1>Lobby Sette Multiplayer</h1>

    <input v-model="roomCode" placeholder="Codice stanza" />
    <button @click="joinRoom">Entra nella stanza</button>
    <button @click="startGame">Start Game</button>

    <h2>Log socket:</h2>
    <ul>
      <li v-for="msg in logs" :key="msg">{{ msg }}</li>
    </ul>

    <div v-if="gameState">
      <h2>GameState</h2>
      <pre>{{ gameState }}</pre>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue';
import { socket } from '../socket/socket';

export default {
  setup() {
    const roomCode = ref('');
    const logs = ref([]);
    const gameState = ref(null); // stato del gioco

    onMounted(() => {
      socket.on('connect', () => {
        logs.value.push(`Connesso al server: ${socket.id}`);
      });

      // riceve lo stato del gioco aggiornato
      socket.on('game_state', (state) => {
        logs.value.push('GameState aggiornato');
        gameState.value = state;
        console.log(state);
      });
    });

    const joinRoom = () => {
      if (!roomCode.value) return;
      socket.emit('join_room', roomCode.value);
      logs.value.push(`Tentativo di entrare nella stanza ${roomCode.value}`);
    };

    const startGame = () => {
      if (!roomCode.value) return;
      socket.emit('start_game', roomCode.value);
      logs.value.push('Hai avviato la partita');
    };

    return { roomCode, logs, joinRoom, startGame, gameState };
  },
};
</script>
