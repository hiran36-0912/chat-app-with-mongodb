const asyncHandler = require("express-async-handler");
const Message = require("../models/messageModel");
const User = require("../models/userModel");
const Chat = require("../models/chatModel");

const sendMessage = asyncHandler(async (req, res) => {
    const { content, chatId, fileUrl, fileType } = req.body;

    if (!chatId || (!content && !fileUrl)) {
        console.log("Invalid data passed into request");
        return res.sendStatus(400);
    }

    var newMessage = {
        sender: req.user._id,
        content: content,
        chat: chatId,
        fileUrl: fileUrl,
        fileType: fileType,
    };

    try {
        var message = await Message.create(newMessage);

        message = await message.populate("sender", "name pic");
        message = await message.populate("chat");
        message = await User.populate(message, {
            path: "chat.users",
            select: "name pic email",
        });

        await Chat.findByIdAndUpdate(req.body.chatId, {
            latestMessage: message,
        });

        res.json(message);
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
            .populate("chat")
            .lean();

        res.json(messages);
    } catch (error) {
        res.status(400);
        throw new Error(error.message);
    }
});

const searchMessages = asyncHandler(async (req, res) => {
    const { chatId, keyword } = req.query;

    try {
        const messages = await Message.find({
            chat: chatId,
            content: { $regex: keyword, $options: "i" },
        })
            .populate("sender", "name pic email")
            .populate("chat")
            .lean();

        res.json(messages);
    } catch (error) {
        res.status(400);
        throw new Error(error.message);
    }
});

const markAsSeen = asyncHandler(async (req, res) => {
    const { chatId } = req.body;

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

    try {
        const message = await Message.findByIdAndUpdate(
            messageId,
            { content, isEdited: true },
            { new: true }
        )
            .populate("sender", "name pic")
            .populate("chat");

        res.json(message);
    } catch (error) {
        res.status(400);
        throw new Error(error.message);
    }
});

const deleteMessageEveryone = asyncHandler(async (req, res) => {
    const { messageId } = req.body;

    try {
        const message = await Message.findByIdAndUpdate(
            messageId,
            {
                content: "This message was deleted",
                fileUrl: null,
                fileType: null,
                isDeletedEveryone: true,
            },
            { new: true }
        )
            .populate("sender", "name pic")
            .populate("chat");

        res.json(message);
    } catch (error) {
        res.status(400);
        throw new Error(error.message);
    }
});

const deleteMessageMe = asyncHandler(async (req, res) => {
    const { messageId } = req.body;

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
