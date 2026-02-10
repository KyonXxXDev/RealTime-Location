import express from 'express';
import http from 'node:http';
import { PORT } from './src/util/config.js';
import { Server } from 'socket.io';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*" }
});

io.on('connection', (socket) => {
  console.log('Usuario conectado:', socket.id);
  // Recibe ubicación del cliente y la retransmite a TODOS los conectados
  socket.on('send-location', (data) => {
    // data = { latitude, longitude, id? }
    io.emit('receive-location', {
      id: socket.id,          // cada dispositivo tiene su propio id
      ...data
    });
  });

  socket.on('disconnect', () => {
    console.log('Usuario desconectado:', socket.id);
    // Opcional: avisar a los demás que se fue
    io.emit('user-disconnected', socket.id);
  });
});

app.use(express.static(join(__dirname, 'src/public')));
app.disable('x-powered-by');
app.get("/", (request, response) => {
  response.sendFile(join(__dirname, 'src/public', '/index.html'));
});

server.listen(PORT, () => {
  console.info(`Server listening on port http://localhost:${PORT}`);
});