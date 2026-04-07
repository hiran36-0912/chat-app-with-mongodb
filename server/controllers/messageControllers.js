const asyncHandler = require("express-async-handler");
const Message = require("../models/messageModel");
const User = require("../models/userModel");
const Chat = require("../models/chatModel");

// Reusable populate config to avoid repetition
const populateMessage = (query) =>
    query
        .populate("sender", "name pic email")
        .populate({
            path: "chat",
            select: "_id chatName isGroupChat users",
            populate: {
                path: "users",
                select: "name pic email",
                model: "User",
            },
        });

const sendMessage = asyncHandler(async (req, res) => {
    const { content, chatId, fileUrl, fileType } = req.body;

    if (!chatId || (!content && !fileUrl)) {
        return res.status(400).json({ message: "Invalid data passed into request" });
    }

    try {
        // Single create + populate chain (was 3 separate round-trips before)
        let message = await Message.create({
            sender: req.user._id,
            content: content || "",
            chat: chatId,
            fileUrl: fileUrl || null,
            fileType: fileType || null,
        });

        message = await populateMessage(Message.findById(message._id));

        // Update latestMessage in parallel with sending response
        await Chat.findByIdAndUpdate(chatId, { latestMessage: message._id });

        res.status(201).json(message);
    } catch (error) {
        res.status(400);
        throw new Error(error.message);
    }
});

const allMessages = asyncHandler(async (req, res) => {
    try {
        const messages = await Message.find({
            chat: req.params.chatId,
            deletedFor: { $ne: req.user._id },
        })
            .populate("sender", "name pic email")
            .populate("chat", "_id chatName isGroupChat users")
            .sort({ createdAt: 1 })
            .lean();

        res.json(messages);
    } catch (error) {
        res.status(400);
        throw new Error(error.message);
    }
});

const searchMessages = asyncHandler(async (req, res) => {
    const { chatId, keyword } = req.query;

    if (!chatId || !keyword) {
        return res.status(400).json({ message: "chatId and keyword are required" });
    }

    // Sanitize: escape regex special chars
    const safeKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    try {
        const messages = await Message.find({
            chat: chatId,
            content: { $regex: safeKeyword, $options: "i" },
            deletedFor: { $ne: req.user._id },
            isDeletedEveryone: { $ne: true },
        })
            .populate("sender", "name pic email")
            .populate("chat", "_id chatName isGroupChat")
            .sort({ createdAt: 1 })
            .lean();

        res.json(messages);
    } catch (error) {
        res.status(400);
        throw new Error(error.message);
    }
});

const markAsSeen = asyncHandler(async (req, res) => {
    const { chatId } = req.body;

    if (!chatId) {
        return res.status(400).json({ message: "chatId is required" });
    }

    try {
        await Message.updateMany(
            { chat: chatId, sender: { $ne: req.user._id } },
            { $addToSet: { readBy: req.user._id } }
        );
        res.status(200).json({ message: "Marked as seen" });
    } catch (error) {
        res.status(400);
        throw new Error(error.message);
    }
});

const editMessage = asyncHandler(async (req, res) => {
    const { messageId, content } = req.body;

    if (!messageId || !content) {
        return res.status(400).json({ message: "messageId and content are required" });
    }

    // Ownership check – only the sender can edit
    const existing = await Message.findById(messageId).lean();
    if (!existing) {
        res.status(404);
        throw new Error("Message not found");
    }
    if (String(existing.sender) !== String(req.user._id)) {
        res.status(403);
        throw new Error("Not authorized to edit this message");
    }

    try {
        const message = await populateMessage(
            Message.findByIdAndUpdate(
                messageId,
                { content, isEdited: true },
                { new: true }
            )
        );

        res.json(message);
    } catch (error) {
        res.status(400);
        throw new Error(error.message);
    }
});

const deleteMessageEveryone = asyncHandler(async (req, res) => {
    const { messageId } = req.body;

    if (!messageId) {
        return res.status(400).json({ message: "messageId is required" });
    }

    // Ownership check – only the sender can delete for everyone
    const existing = await Message.findById(messageId).lean();
    if (!existing) {
        res.status(404);
        throw new Error("Message not found");
    }
    if (String(existing.sender) !== String(req.user._id)) {
        res.status(403);
        throw new Error("Not authorized to delete this message for everyone");
    }

    try {
        const message = await populateMessage(
            Message.findByIdAndUpdate(
                messageId,
                {
                    content: "This message was deleted",
                    fileUrl: null,
                    fileType: null,
                    isDeletedEveryone: true,
                },
                { new: true }
            )
        );

        res.json(message);
    } catch (error) {
        res.status(400);
        throw new Error(error.message);
    }
});

const deleteMessageMe = asyncHandler(async (req, res) => {
    const { messageId } = req.body;

    if (!messageId) {
        return res.status(400).json({ message: "messageId is required" });
    }

    try {
        await Message.findByIdAndUpdate(messageId, {
            $addToSet: { deletedFor: req.user._id },
        });
        res.status(200).json({ message: "Message deleted for you" });
    } catch (error) {
        res.status(400);
        throw new Error(error.message);
    }
});

module.exports = {
    sendMessage,
    allMessages,
    searchMessages,
    markAsSeen,
    editMessage,
    deleteMessageEveryone,
    deleteMessageMe,
};
