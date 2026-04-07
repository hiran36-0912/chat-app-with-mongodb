import { useEffect, useState, useCallback, useRef } from "react";
import { ChatState } from "../../Context/ChatProvider";
import { toast } from "react-toastify";
import axiosInstance from "../../config/axiosInstance";
import { getSocket } from "../../config/socket";
import { FaArrowLeft, FaPaperclip, FaSmile, FaSearch, FaPaperPlane, FaEllipsisV } from "react-icons/fa";
import EmojiPicker from "emoji-picker-react";
import { getSender, getSenderFull, getLastSeen } from "../../config/ChatLogics";
import ScrollableChat from "./ScrollableChat";
import UpdateGroupChatModal from "../miscellaneous/UpdateGroupChatModal";
import ProfileModal from "../miscellaneous/ProfileModal";
import MessageSearch from "./MessageSearch";
import "./SingleChat.css";

var selectedChatCompare;

const SingleChat = ({ fetchAgain, setFetchAgain }) => {
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [newMessage, setNewMessage] = useState("");
    const [socketConnected, setSocketConnected] = useState(false);
    const [typing, setTyping] = useState(false);
    const [isTyping, setIsTyping] = useState(false);
    const [showEmoji, setShowEmoji] = useState(false);
    const [previewFile, setPreviewFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState("");
    const [showSearch, setShowSearch] = useState(false);
    const [otherUserOnline, setOtherUserOnline] = useState(false);
    const [lastSeenTime, setLastSeenTime] = useState("");
    const [isEditMode, setIsEditMode] = useState(false);
    const [editMessageId, setEditMessageId] = useState(null);

    const typingTimerRef = useRef(null);

    const { user, selectedChat, setSelectedChat, notification, setNotification } = ChatState();

    // ── Socket setup (singleton) ─────────────────────────────────
    useEffect(() => {
        const socket = getSocket();
        socket.emit("setup", user);
        socket.on("connected", () => setSocketConnected(true));

        if (Notification.permission !== "granted") {
            Notification.requestPermission();
        }

        // No disconnect here – singleton lives on
    }, [user]);

    // ── Socket event listeners ───────────────────────────────────
    useEffect(() => {
        const socket = getSocket();

        const onTyping = () => setIsTyping(true);
        const onStopTyping = () => setIsTyping(false);

        const onUserOnline = (userId) => {
            if (selectedChat && !selectedChat.isGroupChat) {
                const otherUser = getSenderFull(user, selectedChat.users);
                if (otherUser._id === userId) setOtherUserOnline(true);
            }
        };

        const onUserOffline = ({ userId, lastSeen }) => {
            if (selectedChat && !selectedChat.isGroupChat) {
                const otherUser = getSenderFull(user, selectedChat.users);
                if (otherUser._id === userId) {
                    setOtherUserOnline(false);
                    setLastSeenTime(getLastSeen(lastSeen));
                }
            }
        };

        const onMessageSeen = ({ chatId, userId }) => {
            if (selectedChatCompare?._id === chatId) {
                setMessages((prev) => prev.map((m) =>
                    m.sender._id !== userId
                        ? { ...m, readBy: [...new Set([...(m.readBy || []), userId])] }
                        : m
                ));
            }
        };

        const onMessageDelivered = ({ chatId, userId }) => {
            if (selectedChatCompare?._id === chatId) {
                setMessages((prev) => prev.map((m) =>
                    m.sender._id !== userId
                        ? { ...m, deliveredTo: [...new Set([...(m.deliveredTo || []), userId])] }
                        : m
                ));
            }
        };

        const onMessageDeleted = (deletedMessage) => {
            if (selectedChatCompare?._id === deletedMessage?.chat?._id) {
                setMessages((prev) => prev.map((m) => m._id === deletedMessage._id ? deletedMessage : m));
            }
        };

        const onMessageEdited = (editedMessage) => {
            if (selectedChatCompare?._id === editedMessage?.chat?._id) {
                setMessages((prev) => prev.map((m) => m._id === editedMessage._id ? editedMessage : m));
            }
        };

        const onMessageReceived = (newMessageReceived) => {
            if (!selectedChatCompare || selectedChatCompare._id !== newMessageReceived.chat._id) {
                if (!notification.find((n) => n._id === newMessageReceived._id)) {
                    setNotification([newMessageReceived, ...notification]);
                    setFetchAgain(!fetchAgain);
                    showBrowserNotification(
                        `New message from ${newMessageReceived.sender.name}`,
                        newMessageReceived.content || "Sent an attachment"
                    );
                }
                const socket = getSocket();
                if (socket) {
                    socket.emit("message delivered", { chatId: newMessageReceived.chat._id, userId: user._id });
                }
            } else {
                setMessages((prev) => [...prev, newMessageReceived]);
                socket.emit("message delivered", { chatId: selectedChatCompare._id, userId: user._id });
                socket.emit("message seen", { chatId: selectedChatCompare._id, userId: user._id });
            }
        };

        socket.on("typing", onTyping);
        socket.on("stop typing", onStopTyping);
        socket.on("user online", onUserOnline);
        socket.on("user offline", onUserOffline);
        socket.on("message seen", onMessageSeen);
        socket.on("message delivered", onMessageDelivered);
        socket.on("message deleted", onMessageDeleted);
        socket.on("message edited", onMessageEdited);
        socket.on("message received", onMessageReceived);

        return () => {
            socket.off("typing", onTyping);
            socket.off("stop typing", onStopTyping);
            socket.off("user online", onUserOnline);
            socket.off("user offline", onUserOffline);
            socket.off("message seen", onMessageSeen);
            socket.off("message delivered", onMessageDelivered);
            socket.off("message deleted", onMessageDeleted);
            socket.off("message edited", onMessageEdited);
            socket.off("message received", onMessageReceived);
        };
    }, [selectedChat, user, notification, fetchAgain, setFetchAgain, setNotification]);

    const showBrowserNotification = (title, body) => {
        if (Notification.permission === "granted" && document.hidden) {
            new Notification(title, { body });
        }
    };

    // ── Fetch Messages ───────────────────────────────────────────
    const fetchMessages = useCallback(async () => {
        if (!selectedChat) return;
        setLoading(true);
        try {
            const { data } = await axiosInstance.get(`/api/message/${selectedChat._id}`);
            setMessages(data);
            const socket = getSocket();
            if (socket) {
                socket.emit("join chat", selectedChat._id);
                socket.emit("message seen", { chatId: selectedChat._id, userId: user._id });
            }
        } catch {
            toast.error("Failed to load messages", { theme: "dark" });
        } finally {
            setLoading(false);
        }
    }, [selectedChat, user]);

    useEffect(() => {
        fetchMessages();
        selectedChatCompare = selectedChat;

        if (selectedChat && !selectedChat.isGroupChat) {
            const otherUser = getSenderFull(user, selectedChat.users);
            setOtherUserOnline(otherUser?.isOnline || false);
            setLastSeenTime(getLastSeen(otherUser?.lastSeen));
        }
    }, [selectedChat]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Send Message ─────────────────────────────────────────────
    const sendMessage = async (event) => {
        if ((event.key === "Enter" || event.type === "click") && newMessage.trim()) {
            const socket = getSocket();
            socket.emit("stop typing", selectedChat._id);

            const messageContent = newMessage.trim();
            setNewMessage("");
            setShowEmoji(false);

            try {
                if (isEditMode) {
                    const { data } = await axiosInstance.put("/api/message/edit", {
                        messageId: editMessageId,
                        content: messageContent,
                    });
                    socket.emit("message edited", data);
                    setMessages((prev) => prev.map((m) => m._id === data._id ? data : m));
                    setIsEditMode(false);
                    setEditMessageId(null);
                    return;
                }

                const { data } = await axiosInstance.post("/api/message", {
                    content: messageContent,
                    chatId: selectedChat._id,
                });
                socket.emit("new message", data);
                setMessages((prev) => [...prev, data]);
            } catch {
                toast.error("Failed to send message", { theme: "dark" });
            }
        }
    };

    const onEdit = (message) => {
        setIsEditMode(true);
        setEditMessageId(message._id);
        setNewMessage(message.content);
    };

    const cancelEdit = () => {
        setIsEditMode(false);
        setEditMessageId(null);
        setNewMessage("");
    };

    const onDeleteEveryone = async (messageId) => {
        try {
            const { data } = await axiosInstance.put("/api/message/delete-everyone", { messageId });
            getSocket().emit("message deleted", data);
            setMessages((prev) => prev.map((m) => m._id === data._id ? data : m));
        } catch (err) {
            const msg = err.response?.data?.message || "Failed to delete message";
            toast.error(msg, { theme: "dark" });
        }
    };

    const onDeleteMe = async (messageId) => {
        try {
            await axiosInstance.put("/api/message/delete-me", { messageId });
            setMessages((prev) => prev.filter((m) => m._id !== messageId));
        } catch {
            toast.error("Failed to delete message", { theme: "dark" });
        }
    };

    // ── File Upload ──────────────────────────────────────────────
    const fileUploadHandler = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setPreviewFile(file);
        const reader = new FileReader();
        reader.onloadend = () => setPreviewUrl(reader.result);
        reader.readAsDataURL(file);
        // reset input so the same file can be re-selected
        e.target.value = "";
    };

    const confirmSendFile = async () => {
        if (!previewFile) return;
        const formData = new FormData();
        formData.append("file", previewFile);
        setLoading(true);
        try {
            const { data: fileUrl } = await axiosInstance.post("/api/upload", formData, {
                headers: { "Content-Type": "multipart/form-data" },
            });
            const fileType = previewFile.type.startsWith("image/") ? "image" : "file";
            const { data: msgData } = await axiosInstance.post("/api/message", {
                content: "",
                chatId: selectedChat._id,
                fileUrl,
                fileType,
            });
            getSocket().emit("new message", msgData);
            setMessages((prev) => [...prev, msgData]);
            setPreviewFile(null);
            setPreviewUrl("");
        } catch {
            toast.error("File upload failed", { theme: "dark" });
        } finally {
            setLoading(false);
        }
    };

    const onEmojiClick = (emojiObject) => setNewMessage((prev) => prev + emojiObject.emoji);

    // ── Typing Indicator (fixed debounce) ────────────────────────
    const typingHandler = (e) => {
        setNewMessage(e.target.value);
        if (!socketConnected) return;

        const socket = getSocket();
        if (!typing) {
            setTyping(true);
            socket.emit("typing", selectedChat._id);
        }

        // Clear previous timer before setting a new one
        if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
        typingTimerRef.current = setTimeout(() => {
            socket.emit("stop typing", selectedChat._id);
            setTyping(false);
        }, 3000);
    };

    // ── Loading Skeleton ─────────────────────────────────────────
    const renderSkeleton = () => (
        <div className="message-skeleton-container">
            {[...Array(6)].map((_, i) => (
                <div key={i} className={`skeleton-row ${i % 2 === 0 ? "skeleton-left" : "skeleton-right"}`}>
                    {i % 2 === 0 && <div className="skeleton-avatar" />}
                    <div className="skeleton-bubble" style={{ width: `${40 + (i * 13) % 35}%` }} />
                </div>
            ))}
        </div>
    );

    return (
        <>
            {selectedChat ? (
                <>
                    <div className="chat-header">
                        <button className="back-btn" onClick={() => setSelectedChat("")}>
                            <FaArrowLeft />
                        </button>

                        {!selectedChat.isGroupChat ? (
                            <div className="chat-control-group">
                                <div className="chat-title-info">
                                    <span className="sender-name">{getSender(user, selectedChat.users)}</span>
                                    <div className={`user-status ${otherUserOnline ? "online" : "offline"}`}>
                                        {otherUserOnline ? "● Online" : lastSeenTime}
                                    </div>
                                </div>
                                <div className="header-actions">
                                    <button className="search-msg-btn" title="Search messages" onClick={() => setShowSearch(true)}>
                                        <FaSearch />
                                    </button>
                                    <ProfileModal user={getSenderFull(user, selectedChat.users)}>
                                        <button className="icon-btn" title="View profile"><FaEllipsisV /></button>
                                    </ProfileModal>
                                </div>
                            </div>
                        ) : (
                            <div className="chat-title-group">
                                <span className="sender-name">{selectedChat.chatName.toUpperCase()}</span>
                                <div style={{ display: "flex", gap: "10px" }}>
                                    <button className="search-msg-btn" title="Search messages" onClick={() => setShowSearch(true)}>
                                        <FaSearch />
                                    </button>
                                    <UpdateGroupChatModal
                                        fetchAgain={fetchAgain}
                                        setFetchAgain={setFetchAgain}
                                        fetchMessages={fetchMessages}
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="chat-body" style={{ position: "relative" }}>
                        {showSearch && (
                            <MessageSearch chatId={selectedChat._id} closeSearch={() => setShowSearch(false)} />
                        )}

                        {loading ? renderSkeleton() : (
                            <div className="messages-container">
                                {messages.length === 0 ? (
                                    <div className="no-messages-state">
                                        <div className="no-messages-icon">💬</div>
                                        <p>No messages yet</p>
                                        <span>Say hello and start the conversation!</span>
                                    </div>
                                ) : (
                                    <ScrollableChat
                                        messages={messages}
                                        onEdit={onEdit}
                                        onDeleteEveryone={onDeleteEveryone}
                                        onDeleteMe={onDeleteMe}
                                    />
                                )}

                                {previewUrl && (
                                    <div className="media-preview-overlay">
                                        <div className="preview-content">
                                            <h3>Preview</h3>
                                            {previewFile?.type.startsWith("image/") ? (
                                                <img src={previewUrl} alt="preview" />
                                            ) : (
                                                <div className="file-preview-info">
                                                    <FaPaperclip />
                                                    <span>{previewFile?.name}</span>
                                                </div>
                                            )}
                                            <div className="preview-actions">
                                                <button onClick={() => { setPreviewFile(null); setPreviewUrl(""); }}>Cancel</button>
                                                <button onClick={confirmSendFile} className="send-btn" disabled={loading}>
                                                    {loading ? "Sending..." : "Send"}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="input-container">
                            {isTyping && <div className="typing-indicator"><span className="typing-dots"><span /><span /><span /></span> typing…</div>}
                            {isEditMode && (
                                <div className="edit-mode-banner">
                                    ✏️ Editing message &nbsp;
                                    <button className="cancel-edit-btn" onClick={cancelEdit}>Cancel</button>
                                </div>
                            )}

                            <div className="input-actions-bar glass-panel fade-in">
                                <div className="emoji-container">
                                    <FaSmile className="action-icon" onClick={() => setShowEmoji(!showEmoji)} title="Emoji" />
                                    {showEmoji && (
                                        <div className="emoji-picker-wrapper">
                                            <div className="emoji-picker-header">
                                                <button className="emoji-back-btn" onClick={() => setShowEmoji(false)}>
                                                    <FaArrowLeft /> Back
                                                </button>
                                            </div>
                                            <EmojiPicker onEmojiClick={onEmojiClick} theme="dark" />
                                        </div>
                                    )}
                                </div>

                                <label htmlFor="file-upload" className="file-upload-label" title="Attach file">
                                    <FaPaperclip className="action-icon" />
                                </label>
                                <input id="file-upload" type="file" onChange={fileUploadHandler} style={{ display: "none" }} />

                                <input
                                    className="message-input"
                                    placeholder={isEditMode ? "Edit your message..." : "Type a message…"}
                                    onChange={typingHandler}
                                    value={newMessage}
                                    onKeyDown={sendMessage}
                                />

                                {newMessage.trim() && (
                                    <button className="send-message-btn" onClick={sendMessage} title="Send">
                                        <FaPaperPlane />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </>
            ) : (
                <div className="no-chat-selected">
                    <div className="no-chat-icon">🗨️</div>
                    <h3>Welcome to the Chat</h3>
                    <p>Select a conversation to start messaging</p>
                </div>
            )}
        </>
    );
};

export default SingleChat;
