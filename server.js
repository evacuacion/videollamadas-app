
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

io.on('connection', socket => {
  console.log('Nuevo usuario conectado:', socket.id);

  socket.on('mensaje', data => {
    socket.broadcast.emit('mensaje', data);
  });

  socket.on('draw', data => {
    socket.broadcast.emit('draw', data);
  });

  socket.on('webrtc', data => {
    socket.broadcast.emit('webrtc', data);
  });

  socket.on('acorde', (acorde) => {
    console.log('Acorde recibido en el servidor:', acorde); 
    socket.broadcast.emit('acorde', acorde); 
  });

});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});







