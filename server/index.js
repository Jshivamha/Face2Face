// server.js
const { Server } = require('socket.io');

const io = new Server(8000, {
  cors: {
    origin: '*',
  },
});

const emailToSocketIdMap = new Map();
const socketIdToEmailMap = new Map();

io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  socket.on('room:join', (data) => {
    const { Email, Room } = data;
    console.log('room:join data:', data);

    emailToSocketIdMap.set(Email, socket.id);
    socketIdToEmailMap.set(socket.id, Email);

    socket.join(Room);

    // Inform everyone already in the room
    io.to(Room).emit('user:joined', { Email, id: socket.id });

    // Acknowledge back to the joiner
    io.to(socket.id).emit('room:join', data);
  });

  socket.on('user:call', ({ to, offer }) => {
    io.to(to).emit('incoming call', { from: socket.id, offer });
  });

  socket.on('call:accepted', ({ to, ans }) => {
    io.to(to).emit('call:accepted', { from: socket.id, ans });
  });

  // (Optional) renegotiation events – not used on client right now
  socket.on('peer:nego:needed', ({ to, offer }) => {
    io.to(to).emit('peer:nego:needed', { from: socket.id, offer });
  });

  socket.on('peer:nego:done', ({ to, ans }) => {
    io.to(to).emit('peer:nego:final', { from: socket.id, ans });
  });

  // ✅ Relay ICE candidates
  socket.on('peer:ice-candidate', ({ to, candidate }) => {
    io.to(to).emit('peer:ice-candidate', { from: socket.id, candidate });
  });

  socket.on('disconnect', () => {
    const email = socketIdToEmailMap.get(socket.id);
    if (email) {
      emailToSocketIdMap.delete(email);
    }
    socketIdToEmailMap.delete(socket.id);
    console.log('Socket disconnected:', socket.id);
  });
});
