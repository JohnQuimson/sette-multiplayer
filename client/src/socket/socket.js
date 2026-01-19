// src/socket/socket.js
import { io } from 'socket.io-client';

const URL = 'http://localhost:3000'; // indirizzo del tuo server Express
export const socket = io(URL);
