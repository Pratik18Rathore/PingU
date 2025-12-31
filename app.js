const express = require("express");
const app = express();
const indexRouter = require("./routes/index");
const path = require("path");

const http = require("http");
const socketIO = require("socket.io")
const server = http.createServer(app);
const io = socketIO(server);

let waitingusers = [];
let rooms = {};
io.on("connection", function (socket) {
  socket.on("joinroom", function () {
    if(waitingusers.length > 0){
        let partner = waitingusers.shift();
        const roomname = `${socket.id}-${partner.id}`;
        socket.join(roomname);
        partner.join(roomname);
        io.to(roomname).emit("joined", roomname);
    } else{
      waitingusers.push(socket);
    }
  });

  socket.on("message", function (data){
    socket.broadcast.to(data.room).emit("message", data.message);
  });

   // SIGNALING (WEBRTC)
  socket.on("signalingMessage", ({ room, message }) => {
    socket.to(room).emit("signalingMessage", message);
  });

  // START VIDEO CALL
  socket.on("startVideoCall", ({ room }) => {
    socket.to(room).emit("incomingCall");
  });

  socket.on("acceptCall", ({ room }) => {
    socket.to(room).emit("callAccepted");
  });

  socket.on("rejectCall", ({ room }) => {
    socket.to(room).emit("callRejected");
  });

  socket.on("disconnect", function () {
  let index = waitingusers.findIndex(
    (waitingUser) => waitingUser.id === socket.id
   );
  waitingusers.splice(index, 1);
});
});


// ✅ CORRECT WAY
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.use("/", indexRouter);

server.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
});
