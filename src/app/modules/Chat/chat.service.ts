import { OfferStatus } from "@prisma/client";
import prisma from "../../../shared/prisma";

// --- Reusable Chat Finder/Creator ---
const getOrCreateChat = async (senderId: string, receiverId: string) => {
  const [user1Id, user2Id] =
    senderId < receiverId ? [senderId, receiverId] : [receiverId, senderId];

  // Try to find chat
  let chat = await prisma.chat.findUnique({
    where: { user1Id_user2Id: { user1Id, user2Id } },
  });

  // If no chat, create one
  if (!chat) {
    chat = await prisma.chat.create({
      data: { user1Id, user2Id },
    });
  }

  return chat;
};

const sendMessage = async (
  senderId: string,
  receiverId: string,
  message?: string,
  fileUrls?: string[]
) => {
  const chat = await getOrCreateChat(senderId, receiverId);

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

const loadChatList = async (userId: string, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;

  const totalChats = await prisma.chat.count({
    where: {
      OR: [
        { user1Id: userId },
        { user2Id: userId },
      ],
    },
  });

  const chats = await prisma.chat.findMany({
    where: {
      OR: [
        { user1Id: userId },
        { user2Id: userId },
      ],
    },
    select: {
      id: true,
      user1Id: true,
      user2Id: true,
      createdAt: true,
    },
    skip,
    take: limit,
  });

  return {
    total: totalChats,
    page,
    limit,
    chats
  };
};

const loadMessages = async (
  senderId: string,
  receiverId: string,
  page = 1,
  limit = 20
) => {
  const skip = (page - 1) * limit;

  const [user1Id, user2Id] =
    senderId < receiverId ? [senderId, receiverId] : [receiverId, senderId];

  const chat = await prisma.chat.findUnique({
    where: { user1Id_user2Id: { user1Id, user2Id } },
    select: { id: true },
  });

  if (!chat) return { chatId: null, items: [], total: 0, page, limit };

  // Fetch Messages
  const messages = await prisma.message.findMany({
    where: { chatId: chat.id },
    select: {
      id: true,
      senderId: true,
      receiverId: true,
      message: true,
      fileUrls: true,
      messageStatus: true,
      createdAt: true,
    },
  });

  // Fetch Offers
  const offers = await prisma.offer.findMany({
    where: { chatId: chat.id },
    select: {
      id: true,
      senderId: true,
      receiverId: true,
      title: true,
      description: true,
      price: true,
      scheduledDate: true,
      scheduledTime: true,
      estimatedArrival: true,
      estimatedWorkTime: true,
      location: true,
      status: true,
      createdAt: true,
    },
  });

  // Add type for frontend
  const contents = [
    ...messages.map((m) => ({ ...m, type: "message" as const })),
    ...offers.map((o) => ({ ...o, type: "offer" as const })),
  ];

  // Sort all items by createdAt DESC
  contents.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  // Apply pagination
  const paginatedItems = contents.slice(skip, skip + limit);

  return {
    chatId: chat.id,
    contents: paginatedItems,
    total: contents.length,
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
  const chat = await getOrCreateChat(senderId, receiverId);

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


const AcceptOrRejectOffer = async (ownerId: string,offerId: string, status: OfferStatus) => {
  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
  });

  if (!offer) {
    throw new Error("Offer not found");
  }


   if(offer.receiverId !== ownerId){
    throw new Error("You are not authorized to accept this offer");
   }

  const updatedOffer = await prisma.offer.update({
    where: { id: offerId },
    data: { status: status },
  });

  return updatedOffer;
};


export const ChatServices = {
  sendMessage,
  loadMessages,
  loadChatList,
  sendOffer,
  AcceptOrRejectOffer,
};
