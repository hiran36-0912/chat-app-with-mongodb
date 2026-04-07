import { useEffect, useState, useCallback } from "react";
import { ChatState } from "../../Context/ChatProvider";
import { toast } from "react-toastify";
import axiosInstance from "../../config/axiosInstance";
import { FaPlus, FaUserCircle } from "react-icons/fa";
import GroupChatModal from "../miscellaneous/GroupChatModal";
import { getSender, getSenderFull } from "../../config/ChatLogics";
import "./MyChats.css";

const ENDPOINT = import.meta.env.MODE === "development" ? "http://localhost:5000" : "";

const formatTimestamp = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
        return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } else if (diffDays === 1) {
        return "Yesterday";
    } else if (diffDays < 7) {
        return date.toLocaleDateString([], { weekday: "short" });
    } else {
        return date.toLocaleDateString([], { month: "short", day: "numeric" });
    }
};

const getLatestMessagePreview = (chat, loggedUser) => {
    if (!chat.latestMessage) return "No messages yet";
    const msg = chat.latestMessage;
    if (msg.isDeletedEveryone) return "🚫 Message deleted";
    if (msg.fileUrl) return msg.fileType === "image" ? "📷 Photo" : "📎 File";
    const content = msg.content || "";
    const prefix = msg.sender?._id === loggedUser?._id ? "You: " : `${msg.sender?.name?.split(" ")[0]}: `;
    const preview = content.length > 40 ? content.substring(0, 40) + "…" : content;
    return prefix + preview;
};

const getPicUrl = (pic) => {
    const defaultPic = "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg";
    if (!pic || pic === defaultPic) return null;
    if (pic.startsWith("http")) return pic;
    return `${ENDPOINT}${pic}`;
};

const MyChats = ({ fetchAgain, setShowSearch }) => {
    const [loggedUser, setLoggedUser] = useState();
    const { selectedChat, setSelectedChat, user, chats, setChats } = ChatState();

    const fetchChats = useCallback(async () => {
        try {
            const { data } = await axiosInstance.get("/api/chat");
            setChats(data);
        } catch {
            toast.error("Failed to load chats", { theme: "dark" });
        }
    }, [setChats]);

    useEffect(() => {
        const stored = localStorage.getItem("userInfo");
        setLoggedUser(stored ? JSON.parse(stored) : null);
        fetchChats();
    }, [fetchAgain, fetchChats]);

    const getAvatar = (chat) => {
        if (!chat.isGroupChat && loggedUser) {
            const other = getSenderFull(loggedUser, chat.users);
            return getPicUrl(other?.pic);
        }
        return null;
    };

    const getOnlineStatus = (chat) => {
        if (!chat.isGroupChat && loggedUser) {
            const other = getSenderFull(loggedUser, chat.users);
            return other?.isOnline;
        }
        return false;
    };

    return (
        <div className={`my-chats-container ${selectedChat ? "hidden-mobile" : ""}`}>
            <div className="my-chats-header">
                <h2>Chats</h2>
                <div className="btn-group">
                    <button className="new-chat-btn" onClick={() => setShowSearch(true)}>
                        <FaPlus /> New Chat
                    </button>
                    <GroupChatModal>
                        <button className="new-group-btn"><FaPlus /> Group</button>
                    </GroupChatModal>
                </div>
            </div>

            <div className="chats-list">
                {chats ? (
                    chats.length > 0 ? (
                        chats.map((chat) => {
                            const avatarUrl = getAvatar(chat);
                            const isOnline = getOnlineStatus(chat);
                            const displayName = !chat.isGroupChat
                                ? getSender(loggedUser, chat.users)
                                : chat.chatName;
                            const preview = getLatestMessagePreview(chat, loggedUser);
                            const timestamp = formatTimestamp(chat.latestMessage?.createdAt || chat.updatedAt);
                            const isSelected = selectedChat?._id === chat._id;

                            return (
                                <div
                                    key={chat._id}
                                    onClick={() => setSelectedChat(chat)}
                                    className={`chat-item ${isSelected ? "selected" : ""}`}
                                >
                                    {/* Avatar */}
                                    <div className="chat-item-avatar-wrap">
                                        {avatarUrl ? (
                                            <img src={avatarUrl} alt={displayName} className="chat-item-avatar" />
                                        ) : (
                                            <div className="chat-item-avatar-placeholder">
                                                {displayName?.[0]?.toUpperCase() || <FaUserCircle />}
                                            </div>
                                        )}
                                        {isOnline && <span className="online-dot" />}
                                    </div>

                                    {/* Text */}
                                    <div className="chat-item-body">
                                        <div className="chat-item-top">
                                            <p className="chat-name">{displayName}</p>
                                            <span className="chat-timestamp">{timestamp}</span>
                                        </div>
                                        <p className="latest-message">{preview}</p>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="no-chats">
                            <div className="no-chats-icon">💬</div>
                            <p>No chats yet</p>
                            <span>Click &ldquo;New Chat&rdquo; to find friends!</span>
                        </div>
                    )
                ) : (
                    <div className="chats-skeleton">
                        {[...Array(5)].map((_, i) => (
                            <div key={i} className="chat-item-skeleton">
                                <div className="skeleton-avatar-sm" />
                                <div className="skeleton-lines">
                                    <div className="skeleton-line" style={{ width: "60%" }} />
                                    <div className="skeleton-line" style={{ width: "80%" }} />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default MyChats;
