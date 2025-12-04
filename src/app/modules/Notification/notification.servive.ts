import { Prisma } from "@prisma/client";
import prisma from "../../../shared/prisma";
import admin from "../../../helpars/firebase/firebase";

const callNotification = async (
  senderId: string,
  receiverId: string,
  fcmToken?: string
) => {
  console.log("notification");

  if (!fcmToken) {
    console.log("Fcm token null");
    return {
      message: "Fcm token null",
    };
  }

  const message = {
    notification: {
      title: "",
      body: "",
    },
    data: {
      userId: receiverId,
    },
    android: {
      notification: {
        channelId: "default_channel", // ✅ camelCase
        sound: "notification_sound", // ✅ no extension
      },
    },
    apns: {
      payload: {
        aps: {
          sound: "notification_sound.aiff", // ✅ with extension for iOS
        },
      },
    },
    token: fcmToken,
  };

  try {
    await admin.messaging().send(message);
    return message;
  } catch (error) {
    console.error("FCM send error:", error); // ✅ log the error
    return message;
  }
};
