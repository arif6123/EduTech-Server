import { Server } from "http";
import { envVars } from "./app/config/env";
import app from "./app";
import { prisma } from "./app/config/prisma";

let server: Server;

const startServer = async () => {
  try {
    await prisma.$connect();
    console.log("Connected to DB!!");

    server = app.listen(Number(envVars.PORT), "0.0.0.0", () => {
      console.log(`Server is listening to port ${envVars.PORT}`);
    });

    // Example usage: handle SIGTERM for clean shutdown
    process.on("SIGTERM", () => {
      console.log("SIGTERM received. Closing server...");
      server.close(async () => {
        await prisma.$disconnect();
        console.log("Server closed and DB disconnected");
      });
    });
  } catch (error) {
    console.error(error);
  }
};

startServer();
