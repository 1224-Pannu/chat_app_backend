// server.js
import express from "express";
import "dotenv/config";
import cors from "cors";
import http from "http";
import { connectDB } from "./lib/db.js";
import userRouter from "./routes/userRoutes.js";
import messageRouter from "./routes/messageRoutes.js";
import { Server } from "socket.io";

// Initialize express app and HTTP server
const app = express();
const server = http.createServer(app);

// Initialize Socket.IO
export const io = new Server(server, {
  cors: {
    origin: "*", // Change to frontend URL in production
    methods: ["GET", "POST"],
  },
});

// Middleware
app.use(cors());
app.use(express.json({ limit: "4mb" }));

// Routes
app.use("/api/status", (req, res) => res.send("✅ Server is live"));
app.use("/api/auth", userRouter);
app.use("/api/messages", messageRouter);

// Online Users Map
export const userSocketMap = new Map();

// Socket.IO connection handler
io.on("connection", (socket) => {
  console.log("🔌 User connected:", socket.id);

  // Listen for 'addUser' event with userId
  socket.on("addUser", (userId) => {
    if (!userId) return;
    userSocketMap.set(userId, socket.id);
    console.log("✅ addUser:", userId);

    io.emit("getOnlineUsers", Array.from(userSocketMap.keys()));
  });

  // Handle real-time message sending
  socket.on("sendMessage", (message) => {
    if (!message || !message.receiverId) {
      console.warn("⚠️ Invalid sendMessage payload:", message);
      return;
    }

    console.log("📨 sendMessage event received:", message);

    const receiverSocketId = userSocketMap.get(message.receiverId);
    if (receiverSocketId) {
      console.log(`📡 Sending newMessage to receiver: ${message.receiverId}`);
      io.to(receiverSocketId).emit("newMessage", message);
    } else {
      console.log(`⚠️ Receiver ${message.receiverId} is offline`);
    }
  });

  // Handle user disconnect
  socket.on("disconnect", () => {
    console.log("❌ Disconnected:", socket.id);

    for (let [userId, sId] of userSocketMap.entries()) {
      if (sId === socket.id) {
        userSocketMap.delete(userId);
        break;
      }
    }

    io.emit("getOnlineUsers", Array.from(userSocketMap.keys()));
  });
});

// Connect DB and start server
(async () => {
  try {
    await connectDB();
    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () => {
      console.log("🚀 Server running on PORT:", PORT);
    });
  } catch (err) {
    console.error("❌ Failed to connect DB or start server:", err);
  }
})();
