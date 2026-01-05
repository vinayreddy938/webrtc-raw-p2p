import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: { origin: "*" },
});

let senderSocket = null;
let receiverSocket = null;

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  
  socket.on("role", ({ type }) => {
    if (type === "sender") {
      senderSocket = socket;
      console.log("Sender registered:", socket.id);
    }

    if (type === "receiver") {
      receiverSocket = socket;
      console.log("Receiver registered:", socket.id);
    }
  });

  
  socket.on("offer", (offer) => {
    if (socket !== senderSocket) return;
    receiverSocket?.emit("offer", offer);
  });

  
  socket.on("answer", (answer) => {
    if (socket !== receiverSocket) return;
    senderSocket?.emit("answer", answer);
  });

  
  socket.on("ice-candidate", (candidate) => {
    if (socket === senderSocket) {
      receiverSocket?.emit("ice-candidate", candidate);
    } else if (socket === receiverSocket) {
      senderSocket?.emit("ice-candidate", candidate);
    }
  });

  socket.on("disconnect", () => {
    if (socket === senderSocket) senderSocket = null;
    if (socket === receiverSocket) receiverSocket = null;
  });
})


httpServer.listen(3000, () => {
  console.log("Signaling server running on port 3000");
});
