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

      <!-- FASE DI DICHIARAZIONE -->
      <div v-if="gameState.phase === 'declaration'">
        <h3>Fase dichiarazione</h3>
        <p>Dealer: {{ dealerName }}</p>
        <p>Turno di: {{ currentPlayer.name }}</p>

        <div v-if="isMyTurn">
          <label for="declaration">Quante prese pensi di fare?</label>
          <input
            id="declaration"
            type="number"
            v-model.number="myDeclaration"
            :min="0"
            :max="handLength"
          />
          <p v-if="forbiddenDeclaration" style="color: red">
            Non puoi dichiarare {{ forbiddenDeclaration }} (penitenza dealer)
          </p>
          <button @click="submitDeclaration">Dichiara</button>
        </div>

        <h4>Dichiarazioni attuali:</h4>
        <ul>
          <li v-for="player in gameState.players" :key="player.id">
            {{ player.name }}:
            <strong>{{
              player.declaration !== null ? player.declaration : '-'
            }}</strong>
          </li>
        </ul>
      </div>

      <!-- FASE DI GIOCO -->
      <div v-if="gameState.phase === 'play'">
        <h3>Fase di gioco</h3>
        <p>Turno di: {{ currentPlayer.name }}</p>

        <!-- Solo il giocatore di turno può giocare -->
        <div v-if="isMyTurn">
          <p>La tua mano:</p>
          <div>
            <button
              v-for="(card, index) in myHand"
              :key="card.suit + card.value + index"
              @click="playCard(card)"
            >
              {{ card.value }}{{ card.suit }}
            </button>
          </div>
        </div>

        <h4>Carte giocate questa mano:</h4>
        <ul>
          <li v-for="c in gameState.currentTrick || []" :key="c.playerId">
            {{ getPlayerName(c.playerId) }}: {{ c.card.value }}{{ c.card.suit }}
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, computed } from 'vue';
import { socket } from '../socket/socket';

export default {
  setup() {
    const roomCode = ref('');
    const logs = ref([]);
    const gameState = ref(null);
    const myDeclaration = ref(0);
    const forbiddenDeclaration = ref(null);

    // --- JOIN / START ---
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

    const submitDeclaration = () => {
      if (
        forbiddenDeclaration.value !== null &&
        myDeclaration.value === forbiddenDeclaration.value
      ) {
        alert(
          `Non puoi dichiarare ${myDeclaration.value}, è la penitenza del dealer!`
        );
        return;
      }
      socket.emit('declare_tricks', {
        roomCode: roomCode.value,
        tricks: myDeclaration.value,
      });
      myDeclaration.value = 0;
    };

    // --- GIOCO CARTE ---
    const playCard = (card) => {
      socket.emit('play_card', {
        roomCode: roomCode.value,
        card,
      });
    };

    const getPlayerName = (id) => {
      const p = gameState.value.players.find((pl) => pl.id === id);
      return p ? p.name : id;
    };

    // --- COMPUTED ---
    const currentPlayer = computed(
      () => gameState.value?.players[gameState.value.turnIndex]
    );
    const isMyTurn = computed(() => currentPlayer.value?.id === socket.id);

    const myHand = computed(
      () => gameState.value?.players.find((p) => p.id === socket.id)?.hand || []
    );

    const handLength = computed(() => myHand.value.length);
    const dealerName = computed(() => {
      const dealer = gameState.value?.players[gameState.value.dealerIndex];
      return dealer ? dealer.name : '-';
    });

    // --- SOCKET LISTENERS ---
    onMounted(() => {
      socket.on('connect', () => {
        logs.value.push(`Connesso al server: ${socket.id}`);
      });

      socket.on('game_state', (state) => {
        console.log(
          'GameState ricevuto:',
          state.players.map((p) => ({ id: p.id, hand: p.hand }))
        );
        logs.value.push('GameState aggiornato');
        gameState.value = state;
      });

      socket.on('dealer_penalty', (forbidden) => {
        forbiddenDeclaration.value = forbidden;
        if (myDeclaration.value === forbidden) myDeclaration.value = 0;
      });
    });

    return {
      roomCode,
      logs,
      gameState,
      joinRoom,
      startGame,
      myDeclaration,
      forbiddenDeclaration,
      submitDeclaration,
      playCard,
      getPlayerName,
      currentPlayer,
      isMyTurn,
      handLength,
      dealerName,
      myHand,
    };
  },
};
</script>

<style scoped>
input {
  width: 60px;
  margin-right: 10px;
}
button {
  padding: 4px 10px;
  margin-top: 5px;
}
</style>
