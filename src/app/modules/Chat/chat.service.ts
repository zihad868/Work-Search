import prisma from "../../../shared/prisma";

const sendMessage = async (
  senderId: string,
  receiverId: string,
  message?: string,
  fileUrls?: string[]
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
      senderId,
      receiverId,
      chatId: chat.id,
      message,
      fileUrls,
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
  page = 1,
  limit = 20
) => {
  // Calculate skip based on page/limit
  const skip = (page - 1) * limit;

  // Normalize pair (important for unique chat)
  const [user1Id, user2Id] =
    senderId < receiverId ? [senderId, receiverId] : [receiverId, senderId];

  // Get chat ID fast
  const chat = await prisma.chat.findUnique({
    where: {
      user1Id_user2Id: { user1Id, user2Id },
    },
    select: { id: true },
  });

  // If chat not found
  if (!chat) {
    return {
      chatId: null,
      messages: [],
      total: 0,
      page,
      limit,
    };
  }

  // Load paginated messages
  const messages = await prisma.message.findMany({
    where: { chatId: chat.id },
    orderBy: { createdAt: "desc" }, // For infinite scroll
    skip,
    take: limit,
  });

  // Count total messages
  const total = await prisma.message.count({
    where: { chatId: chat.id },
  });

  return {
    chatId: chat.id,
    messages,
    total,
    page,
    limit,
  };
};

const sendOffer = async (
  senderId: string,
  receiverId: string,
  title: string,
  description: string,
  price: number,
  scheduledDate: string,
  scheduledTime: string,
  estimatedArrival: string,
  estimatedWorkTime: string,
  location: string
) => {
  console.log("receiverId", receiverId, senderId);

  const [user1Id, user2Id] =
    senderId < receiverId ? [senderId, receiverId] : [receiverId, senderId];

  // 1. Check if chat already exists
  let chat = await prisma.chat.findUnique({
    where: {
      user1Id_user2Id: {
        user1Id,
        user2Id,
      },
    },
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

  const newOffer = await prisma.offer.create({
    data: {
      senderId,
      receiverId,
      chatId: chat.id,
      title,
      description,
      price,
      scheduledDate,
      scheduledTime,
      estimatedArrival,
      estimatedWorkTime,
      location,
    },
  });

  return {
    chat,
    offer: newOffer,
  };
};

export const ChatServices = {
  sendMessage,
  LoadChat,
  sendOffer,
};
