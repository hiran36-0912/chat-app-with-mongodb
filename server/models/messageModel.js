const mongoose = require("mongoose");

const messageSchema = mongoose.Schema(
    {
        sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        content: { type: String, trim: true },
        chat: { type: mongoose.Schema.Types.ObjectId, ref: "Chat", required: true },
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

// Compound index for fetching messages in chat order (most used query)
messageSchema.index({ chat: 1, createdAt: -1 });
// Index for bulk read/delivered updates
messageSchema.index({ chat: 1, sender: 1 });
// Index for search
messageSchema.index({ chat: 1, content: "text" });

const Message = mongoose.model("Message", messageSchema);

module.exports = Message;
