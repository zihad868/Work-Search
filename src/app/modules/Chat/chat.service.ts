import { msgType } from "@prisma/client";
import prisma from "../../../shared/prisma";

const sendMessage = async (
  senderId: string,
  receiverId: string,
  msgType: msgType
) => {
  const chat = await prisma.chat.create({
    data: {
      senderId,
      receiverId,
      msgType: msgType,
    },
  });
  return chat;
};

export const ChatServices = {
  sendMessage,
};
