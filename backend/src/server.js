import http from "http";
import { Server as SocketIOServer } from "socket.io";
import app from "./app.js";
import { env } from "./config/env.js";
import { corsOptions } from "./config/cors.js";
import { testDatabaseConnection } from "./config/db.js";
import { initSocketServer } from "./socket/index.js";

const httpServer = http.createServer(app);

// Socket.IO instance with JWT authentication & least-privilege role rooms
const io = new SocketIOServer(httpServer, {
  cors: corsOptions,
});

const socketEmitters = initSocketServer(io);
app.set("io", io);
app.set("socketEmitters", socketEmitters);

async function startServer() {
  const dbStatus = await testDatabaseConnection();

  httpServer.listen(env.port, () => {
    console.log("========================================");
    console.log(`MediQueue Backend running on http://localhost:${env.port}`);
    console.log(`Health check: http://localhost:${env.port}/api/health`);
    console.log(`Environment:  ${env.nodeEnv}`);
    console.log(
      `MySQL status: ${dbStatus.connected ? "CONNECTED" : `NOT CONNECTED (${dbStatus.message})`}`
    );
    console.log("========================================");
  });
}

startServer();
