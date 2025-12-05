import prisma from "../../../shared/prisma";

const sendMessage = async (
  senderId: string,
  receiverId: string,
  message: string
) => {
  // Sort IDs to get unique chat for both directions
  const [user1Id, user2Id] =
    senderId < receiverId ? [senderId, receiverId] : [receiverId, senderId];

  // 1. Check if chat already exists
  let chat = await prisma.chat.findUnique({
    where: { user1Id_user2Id: { user1Id, user2Id } },
  });

  // 2. Create chat if it doesn't exist
  if (!chat) {
    chat = await prisma.chat.create({
      data: {
        user1Id,
        user2Id,
      },
    });
  }

  // 3. Insert message linked to the chat
  const newMessage = await prisma.message.create({
    data: {
      chatId: chat.id,
      message,
    },
  });

  return {
    chat,
    message: newMessage,
  };
};

const LoadChat = async (
  senderId: string,
  receiverId: string,
  skip = 0,
  limit = 10
) => {
  // Normalize pair (very important for unique chat)
  const [user1Id, user2Id] =
    senderId < receiverId ? [senderId, receiverId] : [receiverId, senderId];

  // Get existing chat only
  const chat = await prisma.chat.findUnique({
    where: {
      user1Id_user2Id: {
        user1Id,
        user2Id,
      },
    },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  return chat;
};

export const ChatServices = {
  sendMessage,
  LoadChat,
};
