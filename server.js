const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static(path.join(__dirname, "public")));

const rooms = new Map();
function makeCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  do {
    code = Array.from({length: 5}, () => chars[Math.floor(Math.random()*chars.length)]).join("");
  } while (rooms.has(code));
  return code;
}
io.on("connection", socket => {
  socket.on("create-room", name => {
    const code = makeCode();
    const room = { code, players: [], state: { turn: 1, dice: [], moves: [], status: "waiting" } };
    rooms.set(code, room);
    joinRoom(socket, room, name);
  });
  socket.on("join-room", ({code, name}) => {
    const room = rooms.get(String(code || "").trim().toUpperCase());
    if (!room) return socket.emit("notice", "این اتاق پیدا نشد.");
    if (room.players.length >= 2) return socket.emit("notice", "ظرفیت اتاق پر است.");
    joinRoom(socket, room, name);
  });
  socket.on("roll-dice", () => {
    const room = roomFor(socket);
    if (!room || room.players.length !== 2) return;
    const player = room.players.findIndex(p => p.id === socket.id) + 1;
    if (player !== room.state.turn || room.state.dice.length) return;
    const a = 1 + Math.floor(Math.random()*6), b = 1 + Math.floor(Math.random()*6);
    room.state.dice = a === b ? [a,a,a,a] : [a,b];
    io.to(room.code).emit("game-state", room);
  });
  socket.on("pass-turn", () => {
    const room = roomFor(socket);
    if (!room || room.players.length !== 2) return;
    const player = room.players.findIndex(p => p.id === socket.id) + 1;
    if (player !== room.state.turn) return;
    room.state.turn = room.state.turn === 1 ? 2 : 1;
    room.state.dice = [];
    io.to(room.code).emit("game-state", room);
  });
  socket.on("disconnect", () => {
    for (const [code, room] of rooms) {
      const before = room.players.length;
      room.players = room.players.filter(p => p.id !== socket.id);
      if (room.players.length !== before) {
        if (!room.players.length) rooms.delete(code);
        else io.to(code).emit("notice", "حریف از اتاق خارج شد.");
        io.to(code).emit("game-state", room);
      }
    }
  });
});
function joinRoom(socket, room, name) {
  const cleanName = String(name || "بازیکن").slice(0, 18);
  room.players.push({ id: socket.id, name: cleanName });
  socket.join(room.code);
  socket.emit("joined", { code: room.code, player: room.players.length });
  io.to(room.code).emit("game-state", room);
}
function roomFor(socket) {
  for (const room of rooms.values()) if (room.players.some(p => p.id === socket.id)) return room;
  return null;
}
const port = process.env.PORT || 3000;
server.listen(port, () => console.log(`Backgammon server running on ${port}`));
