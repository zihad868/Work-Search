import { ChatType } from "@prisma/client";
import prisma from "../../../shared/prisma";

const sendMessage = async (
  senderId: string,
  receiverId: string,
  chatType: ChatType,
  message: string
) => {
  const chat = await prisma.chat.create({
    data: {
      senderId,
      receiverId,
      chatType: chatType,
      message: message,
    },
  });
  return chat;
};

export const ChatServices = {
  sendMessage,
};
