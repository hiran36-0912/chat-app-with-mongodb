const asyncHandler = require("express-async-handler");
const Chat = require("../models/chatModel");
const User = require("../models/userModel");

const accessChat = asyncHandler(async (req, res) => {
    const { userId } = req.body;

    if (!userId) {
        return res.status(400).json({ message: "UserId param not sent with request" });
    }

    let isChat = await Chat.find({
        isGroupChat: false,
        $and: [
            { users: { $elemMatch: { $eq: req.user._id } } },
            { users: { $elemMatch: { $eq: userId } } },
        ],
    })
        .populate("users", "-password")
        .populate({
            path: "latestMessage",
            populate: { path: "sender", select: "name pic email" },
        })
        .lean();

    if (isChat.length > 0) {
        return res.json(isChat[0]);
    }

    try {
        const createdChat = await Chat.create({
            chatName: "sender",
            isGroupChat: false,
            users: [req.user._id, userId],
        });

        const fullChat = await Chat.findById(createdChat._id)
            .populate("users", "-password")
            .lean();

        res.status(200).json(fullChat);
    } catch (error) {
        res.status(400);
        throw new Error(error.message);
    }
});

const fetchChats = asyncHandler(async (req, res) => {
    try {
        // Properly awaited — was using .then() inside async before
        let results = await Chat.find({ users: { $elemMatch: { $eq: req.user._id } } })
            .populate("users", "-password")
            .populate("groupAdmin", "-password")
            .populate({
                path: "latestMessage",
                populate: { path: "sender", select: "name pic email" },
            })
            .sort({ updatedAt: -1 })
            .lean();

        res.status(200).json(results);
    } catch (error) {
        res.status(400);
        throw new Error(error.message);
    }
});

const createGroupChat = asyncHandler(async (req, res) => {
    if (!req.body.users || !req.body.name) {
        return res.status(400).json({ message: "Please fill all the fields" });
    }

    let users;
    try {
        users = JSON.parse(req.body.users);
    } catch {
        return res.status(400).json({ message: "Invalid users format" });
    }

    if (users.length < 2) {
        return res.status(400).json({ message: "More than 2 users are required to form a group chat" });
    }

    users.push(req.user._id);

    try {
        const groupChat = await Chat.create({
            chatName: req.body.name,
            users,
            isGroupChat: true,
            groupAdmin: req.user._id,
        });

        const fullGroupChat = await Chat.findById(groupChat._id)
            .populate("users", "-password")
            .populate("groupAdmin", "-password")
            .lean();

        res.status(200).json(fullGroupChat);
    } catch (error) {
        res.status(400);
        throw new Error(error.message);
    }
});

const renameGroup = asyncHandler(async (req, res) => {
    const { chatId, chatName } = req.body;

    if (!chatId || !chatName) {
        return res.status(400).json({ message: "chatId and chatName are required" });
    }

    const updatedChat = await Chat.findByIdAndUpdate(
        chatId,
        { chatName },
        { new: true }
    )
        .populate("users", "-password")
        .populate("groupAdmin", "-password")
        .lean();

    if (!updatedChat) {
        res.status(404);
        throw new Error("Chat Not Found");
    }

    res.json(updatedChat);
});

const addToGroup = asyncHandler(async (req, res) => {
    const { chatId, userId } = req.body;

    const added = await Chat.findByIdAndUpdate(
        chatId,
        { $addToSet: { users: userId } }, // $addToSet prevents duplicates
        { new: true }
    )
        .populate("users", "-password")
        .populate("groupAdmin", "-password")
        .lean();

    if (!added) {
        res.status(404);
        throw new Error("Chat Not Found");
    }

    res.json(added);
});

const removeFromGroup = asyncHandler(async (req, res) => {
    const { chatId, userId } = req.body;

    const removed = await Chat.findByIdAndUpdate(
        chatId,
        { $pull: { users: userId } },
        { new: true }
    )
        .populate("users", "-password")
        .populate("groupAdmin", "-password")
        .lean();

    if (!removed) {
        res.status(404);
        throw new Error("Chat Not Found");
    }

    res.json(removed);
});

module.exports = {
    accessChat,
    fetchChats,
    createGroupChat,
    renameGroup,
    addToGroup,
    removeFromGroup,
};
