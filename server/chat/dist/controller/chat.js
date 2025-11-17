import axios from "axios";
import TryCatch from "../config/tryCatch.js";
import Chat from "../model/chat.js";
import Messages from "../model/messages.js";
import { getReciverScoketId, io } from "../config/socket.js";
export const createNewChat = TryCatch(async (req, res) => {
    const userId = req.user?._id;
    const { otherUserId } = req.body;
    if (!otherUserId) {
        res.status(400).json({
            message: "Other userId is required"
        });
        return;
    }
    const existingChat = await Chat.findOne({ users: { $all: [userId, otherUserId], $size: 2 }, });
    if (existingChat) {
        res.json({
            message: "Chat already exitst",
            chatId: existingChat._id
        });
        return;
    }
    const newChat = await Chat.create({
        users: [userId, otherUserId]
    });
    res.json(201).json({
        message: "New Chat Created",
        chatId: newChat._id
    });
});
export const getAllChats = TryCatch(async (req, res) => {
    const userId = req.user?._id;
    if (!userId) {
        res.status(400).json({
            message: "userId missing"
        });
        return;
    }
    const chats = await Chat.find({ users: userId }).sort({ updatedAt: -1 });
    const chatWithUserData = await Promise.all(chats.map(async (chat) => {
        const otherUserId = chat.users.find((id) => id !== userId);
        // message unseen
        const unseenCount = await Messages.countDocuments({
            chatId: chat._id,
            sender: { $ne: userId },
            seen: false
        });
        try {
            const { data } = await axios.get(`${process.env.USER_SERVICE}/api/v1/user/${otherUserId}`);
            return {
                user: data,
                chat: {
                    ...chat.toObject(),
                    latestMessage: chat.latestMessage || null,
                    unseenCount,
                }
            };
        }
        catch (error) {
            console.log(error);
            return {
                user: { _id: otherUserId, name: "Unknown User" },
                chat: {
                    ...chat.toObject(),
                    latestMessage: chat.latestMessage || null,
                    unseenCount,
                }
            };
        }
    }));
    res.json({
        chats: chatWithUserData,
    });
});
export const sendMessage = TryCatch(async (req, res) => {
    const senderId = req.user?._id;
    const { chatId, text } = req.body;
    const imageFile = req.file;
    if (!senderId) {
        res.status(401).json({
            message: "unauthorized request"
        });
        return;
    }
    if (!chatId) {
        res.status(400).json({
            message: "ChatId is required",
        });
        return;
    }
    if (!text && !imageFile) {
        res.status(400).json({
            message: "Either text or image is required",
        });
        return;
    }
    const chat = await Chat.findById(chatId);
    if (!chat) {
        res.status(404).json({
            message: "Chat not found"
        });
        return;
    }
    const isUserInChat = chat.users.some((userId) => userId.toString() === senderId.toString());
    if (!isUserInChat) {
        res.status(403).json({
            message: "You are not a participant of this chat"
        });
        return;
    }
    const otherUserId = chat.users.find((userId) => userId.toString() !== senderId.toString());
    if (!otherUserId) {
        res.status(401).json({
            messsage: "No other user"
        });
    }
    // socket setup
    const recieverSocketId = getReciverScoketId(otherUserId?.toString());
    let isReciverInChatRoom = false;
    if (recieverSocketId) {
        const recieverSocket = io.sockets.sockets.get(recieverSocketId);
        if (recieverSocket && recieverSocket.rooms.has(chatId)) {
            isReciverInChatRoom = true;
        }
    }
    let messageData = {
        chatId: chatId,
        sender: senderId,
        seen: isReciverInChatRoom,
        seenAt: isReciverInChatRoom ? new Date() : undefined,
    };
    if (imageFile) {
        messageData.image = {
            url: imageFile.path,
            publicId: imageFile.filename,
        };
        messageData.messageType = "image";
        messageData.text = text || "";
    }
    else {
        messageData.text = text;
        messageData.messageType = "text";
    }
    const message = new Messages(messageData);
    const saveMessage = await message.save();
    const latestMessageText = imageFile ? "📷 Image" : text;
    await Chat.findByIdAndUpdate(chatId, {
        latestMessage: {
            text: latestMessageText,
            sender: senderId,
        },
        updatedAt: new Date(),
    }, { new: true });
    // emit to sockets
    io.to(chatId).emit('newMessage', saveMessage);
    if (recieverSocketId) {
        io.to(recieverSocketId).emit('newMessage', saveMessage);
    }
    const senderScoketId = getReciverScoketId(senderId.toString());
    if (senderScoketId) {
        io.to(senderScoketId).emit('newMessage', saveMessage);
    }
    // mark as seen
    if (isReciverInChatRoom && senderScoketId) {
        io.to(senderScoketId).emit("messageSeen", {
            chatId: chatId,
            seenBy: otherUserId,
            messageIds: [saveMessage._id]
        });
    }
    res.status(200).json({
        message: saveMessage,
        sender: senderId
    });
});
export const getMessagesByChat = TryCatch(async (req, res) => {
    const userId = req.user?._id;
    const { chatId } = req.params;
    if (!userId) {
        res.status(400).json({
            message: "Unauthorized"
        });
        return;
    }
    if (!chatId) {
        res.status(400).json({
            message: "ChatId Required"
        });
        return;
    }
    const chat = await Chat.findById(chatId);
    if (!chat) {
        res.status(404).json({
            message: "Chat not found",
        });
        return;
    }
    const isUserInChat = chat.users.some((userId) => userId.toString() === userId.toString());
    if (!isUserInChat) {
        res.status(403).json({
            message: "You are not a participant of this chat"
        });
        return;
    }
    const messageToMarkSeen = await Messages.find({
        chatId: chatId,
        sender: { $ne: userId },
        seen: false,
    });
    await Messages.updateMany({
        chatId: chatId,
        sender: { $ne: userId },
        seen: false,
    }, {
        seen: true,
        seenAt: new Date(),
    });
    const messages = await Messages.find({ chatId }).sort({ createdAt: 1 });
    const otherUserId = chat.users.find((id) => id !== userId);
    try {
        const { data } = await axios.get(`${process.env.USER_SERVICE}/api/v1/user/${otherUserId}`);
        if (!otherUserId) {
            res.status(400).json({
                message: "No other user",
            });
            return;
        }
        // socket work here
        if (messageToMarkSeen.length > 0) {
            const otherUserSocketId = getReciverScoketId(otherUserId.toString());
            if (otherUserSocketId) {
                io.to(otherUserSocketId).emit('messageSeen', {
                    chatId: chatId,
                    seenBy: userId,
                    messageIds: messageToMarkSeen.map((msg) => msg._id),
                });
            }
        }
        res.json({
            messages,
            user: data,
        });
    }
    catch (error) {
        console.log(error);
        res.json({
            messages,
            user: {
                _id: otherUserId, name: "Unknown User"
            }
        });
    }
});
//# sourceMappingURL=chat.js.map