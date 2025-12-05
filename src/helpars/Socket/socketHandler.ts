// src/socket/chatSocket.ts
import WebSocket, { WebSocketServer } from "ws";
import prisma from "../../shared/prisma";
import { socketAuth } from "./socketAuth";
import { ChatServices } from "../../app/modules/Chat/chat.service";
import { NotificationService } from "../../app/modules/Notification/notification.servive";
import { ChatType } from "@prisma/client";

interface Presence {
  ws: WebSocket;
  status: "active" | "inactive";
  lastSeen: Date | null;
}

const connectedUsers = new Map<string, Presence>();

export function initializeWebSocket(server: any) {
  const wss = new WebSocketServer({ server, path: "/" });
  console.log("✅ WebSocket server running");

  wss.on("connection", async (ws: WebSocket, req) => {
    try {
      const token = req.headers["authorization"] as string;

      if (!token) {
        ws.send(JSON.stringify({ type: "error", message: "Unauthorized" }));
        ws.close();
        return;
      }

      // Authenticate user
      const verifiedUser = await socketAuth(token);
      const senderId = verifiedUser.id;

      // Save presence
      connectedUsers.set(senderId, {
        ws,
        status: "active",
        lastSeen: null,
      });

      console.log(`🟢 User ${senderId} connected`);

      ws.send(
        JSON.stringify({
          type: "connected",
          message: `User ${senderId} authenticated & connected`,
        })
      );

      // --------- HANDLE INCOMING MESSAGES ----------
      ws.on("message", async (msg) => {
        try {
          const data = JSON.parse(msg.toString());

          // ===== SEND MESSAGE =====
          if (data.type === "sendMessage") {
            const { receiverId, message } = data;

            const chatResponse = await ChatServices.sendMessage(
              senderId,
              receiverId,
              ChatType.MESSAGE,
              message
            );

            ws.send(
              JSON.stringify({
                type: "sendMessage",
                answer: chatResponse,
                createdAt: new Date().toISOString(),
              })
            );
          }

          // ===== LOAD MESSAGES =====
          if (data.type === "loadMessages") {
            const { receiverId } = data;
            const { page = 1, limit = 20 } = data;

            const skip = (page - 1) * limit;

            const [messages, totalCount] = await Promise.all([
              prisma.chat.findMany({
                where: {
                  senderId: senderId,
                  receiverId,
                },
                orderBy: { createdAt: "desc" },
                skip,
                take: limit,
              }),
              prisma.chat.count({
                where: {
                  senderId: senderId,
                  receiverId,
                },
              }),
            ]);

            ws.send(
              JSON.stringify({
                type: "loadMessages",
                page,
                limit,
                totalCount,
                totalPages: Math.ceil(totalCount / limit),
                messages: messages.reverse(),
              })
            );
          }

          // ===== Create Call ===== //
          if (data.type === "createCall") {
            const { receiverId } = data;
            const call = await prisma.call.create({
              data: {
                callerId: senderId,
                receiverId: receiverId,
              },
            });

            ws.send(
              JSON.stringify({
                type: "createCall",
                answer: call,
                createdAt: new Date().toISOString(),
              })
            );

            const callReceiver = await prisma.user.findUnique({
              where: {
                id: receiverId,
              },
            });

            // Call Reviver Send Notification
            if (callReceiver?.fcmToken) {
              await NotificationService.CreateCallNotification(
                call.id,
                verifiedUser.name,
                "CALL_ALERT",
                receiverId,
                callReceiver.fcmToken
              );
            }
          }

          // ===== MANUAL DISCONNECT ===== //
          if (data.type === "disconnect") {
            const presence = connectedUsers.get(senderId);
            if (presence) presence.ws.close();
          }
        } catch (error) {
          console.error("❌ Error:", error);
          ws.send(JSON.stringify({ type: "error", message: "Invalid data" }));
        }
      });

      // --------- SOCKET CLOSE ----------
      ws.on("close", async () => {
        const presence = connectedUsers.get(senderId);
        if (presence) {
          connectedUsers.delete(senderId);
          presence.lastSeen = new Date();

          await prisma.user.update({
            where: { id: senderId },
            data: {
              isOnline: false,
              lastSeen: presence.lastSeen,
            },
          });

          console.log(
            `🔴 User ${senderId} disconnected. Last seen: ${presence.lastSeen}`
          );
        }
      });
    } catch (err: any) {
      console.error("❌ WS Auth Error:", err.message);
      ws.send(JSON.stringify({ type: "error", message: "Unauthorized" }));
      ws.close();
    }
  });
}
