const mongoose = require("mongoose");

const messageSchema = mongoose.Schema(
    {
        sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        content: { type: String, trim: true },
        chat: { type: mongoose.Schema.Types.ObjectId, ref: "Chat" },
        readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
        deliveredTo: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
        fileUrl: { type: String },
        fileType: { type: String },
        deletedFor: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
        isDeletedEveryone: { type: Boolean, default: false },
        isEdited: { type: Boolean, default: false },
    },
    { timestamps: true }
);

messageSchema.index({ chat: 1 });
messageSchema.index({ sender: 1 });

const Message = mongoose.model("Message", messageSchema);

module.exports = Message;
