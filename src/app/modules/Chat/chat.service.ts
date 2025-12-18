import { CallStatus, OfferStatus } from "@prisma/client";
import prisma from "../../../shared/prisma";
import ApiError from "../../../errors/ApiErrors";
import httpStatus from "http-status";
import { senderUnableToCreateOffer } from "../../../helpars/Socket/socketHelper";

const ORDER_STATUSES: OfferStatus[] = [
  "ACCEPTED",
  "COMPLETED",
  "CANCEL_REQUESTED",
  "CANCELLED",
];


// --- Reusable Chat Finder/Creator ---
const getOrCreateChat = async (senderId: string, receiverId: string) => {
  // console.log(senderId, receiverId);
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
      OR: [{ user1Id: userId }, { user2Id: userId }],
    },
  });

  const chats = await prisma.chat.findMany({
    where: { OR: [{ user1Id: userId }, { user2Id: userId }] },
    include: {
      // UNREAD COUNTS - messages where user is receiver and not read
      messages: {
        where: {
          receiverId: userId,
          messageStatus: { not: "READ" },
        },
        select: { id: true },
      },
      // UNREAD COUNTS - offers where user is receiver and not read
      offers: {
        where: {
          receiverId: userId,
          isRead: false,
        },
        select: { id: true },
      },

      // Get other user info
      user1: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          profileImage: true,
          isOnline: true,
          lastSeen: true,
        },
      },
      user2: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          profileImage: true,
          isOnline: true,
          lastSeen: true,
        },
      },
    },
    skip,
    take: limit,
    orderBy: { updatedAt: "asc" },
  });

  // Fetch last activity for each chat
  const chatsWithLastActivity = await Promise.all(
    chats.map(async (chat) => {
      const [lastMessage, lastOffer] = await Promise.all([
        prisma.message.findFirst({
          where: { chatId: chat.id },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            message: true,
            messageType: true,
            fileUrls: true,
            createdAt: true,
            senderId: true,
          },
        }),
        prisma.offer.findFirst({
          where: { chatId: chat.id },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            title: true,
            offerStatus: true,
            createdAt: true,
            senderId: true,
          },
        }),
      ]);

      // Determine which is the most recent activity
      const activities = [
        lastMessage && {
          type: "message" as const,
          id: lastMessage.id,
          content:
            lastMessage.message ||
            (lastMessage.fileUrls.length > 0 ? "📎 Attachment" : "Message"),
          messageType: lastMessage.messageType,
          senderId: lastMessage.senderId,
          createdAt: lastMessage.createdAt,
        },
        lastOffer && {
          type: "offer" as const,
          id: lastOffer.id,
          content: lastOffer.title,
          status: lastOffer.offerStatus,
          senderId: lastOffer.senderId,
          createdAt: lastOffer.createdAt,
        },
      ].filter(
        (activity): activity is NonNullable<typeof activity> =>
          activity !== null && activity !== undefined
      );

      const lastActivity =
        activities.sort(
          (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
        )[0] || null;

      // Determine the other user (not the current user)
      const otherUser = chat.user1Id === userId ? chat.user2 : chat.user1;

      return {
        id: chat.id,
        user1Id: chat.user1Id,
        user2Id: chat.user2Id,
        createdAt: chat.createdAt,
        updatedAt: chat.updatedAt,

        //Sender
        sender: {
          id: otherUser.id,
          firstName: otherUser.firstName,
          lastName: otherUser.lastName,
          profileImage: otherUser.profileImage,
          isOnline: otherUser.isOnline,
          lastSeen: otherUser.lastSeen,
        },

        // Last activity
        lastMessage: lastActivity,

        // Unread counts
        unread: {
          total: chat.messages.length + chat.offers.length,
        },
      };
    })
  );

  return {
    total: totalChats,
    page,
    limit,
    chats: chatsWithLastActivity,
  };
};

const OrdersChatList = async (
  userId: string,
  page = 1,
  limit = 10
) => {
  const skip = (page - 1) * limit;

  const totalChats = await prisma.chat.count({
    where: {
      OR: [{ user1Id: userId }, { user2Id: userId }],
      offers: {
        some: {
          offerStatus: { in: ORDER_STATUSES },
        },
      },
    },
  });

  const chats = await prisma.chat.findMany({
    where: {
      OR: [{ user1Id: userId }, { user2Id: userId }],
      offers: {
        some: {
          offerStatus: { in: ORDER_STATUSES },
        },
      },
    },

    include: {
      // 🔥 Unread order count
      offers: {
        where: {
          receiverId: userId,
          isRead: false,
          offerStatus: { in: ORDER_STATUSES },
        },
        select: { id: true },
      },

      user1: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          profileImage: true,
          isOnline: true,
          lastSeen: true,
        },
      },
      user2: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          profileImage: true,
          isOnline: true,
          lastSeen: true,
        },
      },
    },

    skip,
    take: limit,
    orderBy: { updatedAt: "desc" },
  });

  const formattedChats = await Promise.all(
    chats.map(async (chat) => {
      // last order activity
      const lastOffer = await prisma.offer.findFirst({
        where: {
          chatId: chat.id,
          offerStatus: { in: ORDER_STATUSES },
        },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          offerStatus: true,
          createdAt: true,
          senderId: true,
        },
      });

      const otherUser = chat.user1Id === userId ? chat.user2 : chat.user1;

      return {
        id: chat.id,
        user1Id: chat.user1Id,
        user2Id: chat.user2Id,
        createdAt: chat.createdAt,
        updatedAt: chat.updatedAt,

        sender: {
          id: otherUser.id,
          firstName: otherUser.firstName,
          lastName: otherUser.lastName,
          profileImage: otherUser.profileImage,
          isOnline: otherUser.isOnline,
          lastSeen: otherUser.lastSeen,
        },

        // 🔥 Order shown as lastMessage
        lastMessage: lastOffer
          ? {
              type: "offer",
              id: lastOffer.id,
              content: lastOffer.title,
              status: lastOffer.offerStatus,
              senderId: lastOffer.senderId,
              createdAt: lastOffer.createdAt,
            }
          : null,

        unread: {
          total: chat.offers.length,
        },
      };
    })
  );

  return {
    type: "chatList",
    data: {
      total: totalChats,
      page,
      limit,
      chats: formattedChats,
    },
  };
};

const ReadChat = async (chatId: string, receiverId: string) => {
  // Read all messages
  await prisma.message.updateMany({
    where: {
      chatId: chatId,
      receiverId: receiverId,
      messageStatus: { not: "READ" },
    },
    data: {
      messageStatus: "READ",
    },
  });
  
  // Read all offers
  await prisma.offer.updateMany({
    where: {
      chatId: chatId,
      receiverId: receiverId,
      isRead: false,
    },
    data: {
      isRead: true,
    },
  });

  console.log("Chat read");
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

  // // Read chat
  // ReadChat(chat.id, senderId);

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
      offerStatus: true,
      createdAt: true,
    },
  });

  // Fetch Calls
  const calls = await prisma.call.findMany({
    where: { chatId: chat.id },
    select: {
      id: true,
      senderId: true,
      receiverId: true,
      status: true,
      createdAt: true,
    },
  });

  // Add type for frontend
  const contents = [
    ...messages.map((m) => ({ ...m, type: "message" as const })),
    ...offers.map((o) => ({ ...o, type: "offer" as const })),
    ...calls.map((c) => ({ ...c, type: "call" as const })),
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
  const sender = await prisma.user.findUnique({
    where: { id: senderId },
  });

  if (!sender) {
    throw new ApiError(httpStatus.NOT_FOUND, "Sender not found");
  }

  // if (sender.adminApproped === false) {
  //   console.log("Wait for admin approped");
  //   senderUnableToCreateOffer(senderId);
  //   // throw new ApiError(httpStatus.FORBIDDEN, "You are unable to send offer without admin approval")
  //   return;
  // }

  // if (!sender.stripeDetailsSubmitted && !sender.stripePayoutsEnabled) {
  //   console.log("Setup stripe first");
  //   senderUnableToCreateOffer(senderId);
  //   // throw new ApiError(httpStatus.FORBIDDEN, "You are unable to send offer without admin approval")
  //   return;
  // }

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

const AcceptOrRejectOffer = async (
  ownerId: string,
  offerId: string,
  status: OfferStatus
) => {
  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
  });

  if (!offer) {
    throw new Error("Offer not found");
  }

  if (offer.receiverId !== ownerId) {
    throw new Error("You are not authorized to accept this offer");
  }

  const updatedOffer = await prisma.offer.update({
    where: { id: offerId },
    data: { offerStatus: status },
  });

  return updatedOffer;
};

const CreateCall = async (
  senderId: string,
  receiverId: string,
) => {
  const sender = await prisma.user.findUnique({
    where: { id: senderId },
  });

  if (!sender) {
    throw new ApiError(httpStatus.NOT_FOUND, "Sender not found");
  }

  const chat = await getOrCreateChat(senderId, receiverId);

  const newCall = await prisma.call.create({
    data: {
      chatId: chat.id,
      senderId,
      receiverId,
      startTime: new Date(),
    },
  });

  return {
    chat,
    call: newCall,
  };
};

const UpdateCallStatus = async (
  callId: string,
  status: CallStatus
) => {
  const call = await prisma.call.findUnique({
    where: { id: callId },
  });

  if (!call) {
    throw new Error("Call not found");
  }

  const updatedCall = await prisma.call.update({
    where: { id: callId },
    data: { status: status, endTime: new Date() },
  });

  return updatedCall;
};



export const ChatServices = {
  sendMessage,
  loadChatList,
  loadMessages,
  sendOffer,
  AcceptOrRejectOffer,
  OrdersChatList,
  ReadChat,
  CreateCall,
  UpdateCallStatus
};
