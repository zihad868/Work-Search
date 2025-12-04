import prisma from "../../../shared/prisma";
import admin from "../../../helpars/firebase/firebase";

const CreateCallNotification = async (
  callId: string,
  callerName: string,
  notificationType: string,
  receiverId: string,
  fcmToken?: string
) => {
  console.log("Sending call notification...");

  if (!fcmToken) {
    console.log("FCM token is null");
    return { success: false, message: "FCM token is null" };
  }

  const message = {
    notification: {
      title: `${callerName} is calling`,
      body: "Tap to answer the call",
    },
    data: {
      callId,
      notificationType,
      callerName,
      receiverId,
    },
    android: {
      notification: {
        channelId: "default_channel",
        sound: "notification_sound",
        priority: "high" as const,
      },
    },
    apns: {
      payload: {
        aps: {
          sound: "notification_sound.aiff",
          alert: {
            title: `${callerName} is calling`,
            body: "Tap to answer the call",
          },
          category: "CALL_CATEGORY",
        },
      },
    },
    token: fcmToken,
  };

  try {
    const response = await admin.messaging().send(message);
    console.log("FCM notification sent:", response);
    return { success: true, message: "Notification sent", response };
  } catch (error) {
    console.error("FCM send error:", error);
    return { success: false, message: "Notification failed", error };
  }
};

export const NotificationService = {
  CreateCallNotification,
};
