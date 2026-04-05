import { useEffect, useState } from "react";
import { ChatState } from "../../Context/ChatProvider";
import { toast } from "react-toastify";
import axios from "axios";
import io from "socket.io-client";
import { FaArrowLeft, FaPaperclip, FaSmile, FaSearch, FaPaperPlane, FaEllipsisV } from "react-icons/fa";
import EmojiPicker from "emoji-picker-react";
import { getSender, getSenderFull, getLastSeen } from "../../config/ChatLogics";
import ScrollableChat from "./ScrollableChat";
import UpdateGroupChatModal from "../miscellaneous/UpdateGroupChatModal";
import ProfileModal from "../miscellaneous/ProfileModal";
import MessageSearch from "./MessageSearch";
import "./SingleChat.css";

const ENDPOINT = `http://${window.location.hostname}:5000`;
var socket, selectedChatCompare;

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

    const { user, selectedChat, setSelectedChat, notification, setNotification } =
        ChatState();

    useEffect(() => {
        socket = io(ENDPOINT);
        socket.emit("setup", user);
        socket.on("connected", () => setSocketConnected(true));
        
        if (Notification.permission !== "granted") {
            Notification.requestPermission();
        }

        return () => {
            socket.disconnect();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!socket) return;

        socket.on("typing", () => setIsTyping(true));
        socket.on("stop typing", () => setIsTyping(false));

        socket.on("user online", (userId) => {
            if (selectedChat && !selectedChat.isGroupChat) {
                const otherUser = getSenderFull(user, selectedChat.users);
                if (otherUser._id === userId) {
                    setOtherUserOnline(true);
                }
            }
        });

        socket.on("user offline", ({ userId, lastSeen }) => {
            if (selectedChat && !selectedChat.isGroupChat) {
                const otherUser = getSenderFull(user, selectedChat.users);
                if (otherUser._id === userId) {
                    setOtherUserOnline(false);
                    setLastSeenTime(getLastSeen(lastSeen));
                }
            }
        });

        socket.on("message seen", ({ chatId, userId }) => {
            if (selectedChatCompare && selectedChatCompare._id === chatId) {
                setMessages((prev) => prev.map(m =>
                    m.sender._id !== userId ? { ...m, readBy: [...(m.readBy || []), userId] } : m
                ));
            }
        });

        socket.on("message delivered", ({ chatId, userId }) => {
            if (selectedChatCompare && selectedChatCompare._id === chatId) {
                setMessages((prev) => prev.map(m =>
                    m.sender._id !== userId ? { ...m, deliveredTo: [...(m.deliveredTo || []), userId] } : m
                ));
            }
        });

        socket.on("message deleted", (deletedMessage) => {
            if (selectedChatCompare && selectedChatCompare._id === deletedMessage.chat._id) {
                setMessages((prev) => prev.map(m =>
                    m._id === deletedMessage._id ? deletedMessage : m
                ));
            }
        });

        socket.on("message edited", (editedMessage) => {
            if (selectedChatCompare && selectedChatCompare._id === editedMessage.chat._id) {
                setMessages((prev) => prev.map(m =>
                    m._id === editedMessage._id ? editedMessage : m
                ));
            }
        });

        socket.on("message received", (newMessageRecieved) => {
            if (
                !selectedChatCompare ||
                selectedChatCompare._id !== newMessageRecieved.chat._id
            ) {
                if (!notification.includes(newMessageRecieved)) {
                    setNotification([newMessageRecieved, ...notification]);
                    setFetchAgain(!fetchAgain);
                    showNotification(`New message from ${newMessageRecieved.sender.name}`, newMessageRecieved.content || "Sent an attachment");
                }
            } else {
                setMessages((prev) => [...prev, newMessageRecieved]);
                socket.emit("message delivered", { chatId: selectedChatCompare._id, userId: user._id });
                socket.emit("message seen", { chatId: selectedChatCompare._id, userId: user._id });
            }
        });

        return () => {
            socket.off("typing");
            socket.off("stop typing");
            socket.off("user online");
            socket.off("user offline");
            socket.off("message seen");
            socket.off("message delivered");
            socket.off("message deleted");
            socket.off("message edited");
            socket.off("message received");
        };
    }, [selectedChat, user, notification, fetchAgain, setFetchAgain, setNotification]);

    const showNotification = (title, body) => {
        if (Notification.permission === "granted" && document.hidden) {
            new Notification(title, { body });
        }
    };

    const fetchMessages = async () => {
        if (!selectedChat) return;

        try {
            const config = {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                },
            };

            setLoading(true);
            const { data } = await axios.get(
                `/api/message/${selectedChat._id}`,
                config
            );
            setMessages(data);
            setLoading(false);

            socket.emit("join chat", selectedChat._id);
        } catch (error) {
            toast.error("Failed to Load the Messages", { theme: "dark" });
        }
    };

    const sendMessage = async (event) => {
        if ((event.key === "Enter" || event.type === "click") && newMessage) {
            socket.emit("stop typing", selectedChat._id);
            try {
                const config = {
                    headers: {
                        "Content-type": "application/json",
                        Authorization: `Bearer ${user.token}`,
                    },
                };
                const messageContent = newMessage;
                setNewMessage("");
                setShowEmoji(false);

                if (isEditMode) {
                    const { data } = await axios.put(
                        "/api/message/edit",
                        {
                            messageId: editMessageId,
                            content: messageContent,
                        },
                        config
                    );
                    socket.emit("message edited", data);
                    setMessages(messages.map(m => m._id === data._id ? data : m));
                    setIsEditMode(false);
                    setEditMessageId(null);
                    return;
                }

                const { data } = await axios.post(
                    "/api/message",
                    {
                        content: messageContent,
                        chatId: selectedChat._id,
                    },
                    config
                );
                socket.emit("new message", data);
                setMessages([...messages, data]);
            } catch (error) {
                toast.error("Failed to process the Message", { theme: "dark" });
            }
        }
    };

    const onEdit = (message) => {
        setIsEditMode(true);
        setEditMessageId(message._id);
        setNewMessage(message.content);
    };

    const onDeleteEveryone = async (messageId) => {
        try {
            const config = {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                },
            };
            const { data } = await axios.put("/api/message/delete-everyone", { messageId }, config);
            socket.emit("message deleted", data);
            setMessages(messages.map(m => m._id === data._id ? data : m));
        } catch (error) {
            toast.error("Failed to delete message", { theme: "dark" });
        }
    };

    const onDeleteMe = async (messageId) => {
        try {
            const config = {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                },
            };
            await axios.put("/api/message/delete-me", { messageId }, config);
            setMessages(messages.filter(m => m._id !== messageId));
        } catch (error) {
            toast.error("Failed to delete message", { theme: "dark" });
        }
    };

    const fileUploadHandler = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setPreviewFile(file);
        const reader = new FileReader();
        reader.onloadend = () => {
            setPreviewUrl(reader.result);
        };
        reader.readAsDataURL(file);
    };

    const confirmSendFile = async () => {
        if (!previewFile) return;

        const formData = new FormData();
        formData.append("file", previewFile);

        try {
            const config = {
                headers: {
                    "Content-type": "multipart/form-data",
                    Authorization: `Bearer ${user.token}`,
                },
            };

            setLoading(true);
            const { data } = await axios.post("/api/upload", formData, config);

            // Send message with file link
            const msgConfig = {
                headers: {
                    "Content-type": "application/json",
                    Authorization: `Bearer ${user.token}`,
                },
            };

            const fileType = previewFile.type.startsWith("image/") ? "image" : "file";

            const { data: msgData } = await axios.post(
                "/api/message",
                {
                    content: "",
                    chatId: selectedChat._id,
                    fileUrl: data,
                    fileType: fileType,
                },
                msgConfig
            );

            socket.emit("new message", msgData);
            setMessages([...messages, msgData]);
            setPreviewFile(null);
            setPreviewUrl("");
            setLoading(false);
        } catch (error) {
            toast.error("File upload failed", { theme: "dark" });
            setLoading(false);
        }
    };

    const onEmojiClick = (emojiObject) => {
        setNewMessage((prev) => prev + emojiObject.emoji);
    };

    useEffect(() => {
        fetchMessages();
        selectedChatCompare = selectedChat;
        
        if (selectedChat && !selectedChat.isGroupChat) {
            const otherUser = getSenderFull(user, selectedChat.users);
            setOtherUserOnline(otherUser.isOnline);
            setLastSeenTime(getLastSeen(otherUser.lastSeen));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedChat]);

    const typingHandler = (e) => {
        setNewMessage(e.target.value);

        // Typing Indicator Logic
        if (!socketConnected) return;

        if (!typing) {
            setTyping(true);
            socket.emit("typing", selectedChat._id);
        }
        let lastTypingTime = new Date().getTime();
        var timerLength = 3000;
        setTimeout(() => {
            var timeNow = new Date().getTime();
            var timeDiff = timeNow - lastTypingTime;
            if (timeDiff >= timerLength && typing) {
                socket.emit("stop typing", selectedChat._id);
                setTyping(false);
            }
        }, timerLength);
    };

    return (
        <>
            {selectedChat ? (
                <>
                    <div className="chat-header">
                        <button
                            className="back-btn"
                            onClick={() => setSelectedChat("")}
                        >
                            <FaArrowLeft />
                        </button>
                        {!selectedChat.isGroupChat ? (
                            <div className="chat-control-group">
                                <div className="chat-title-info">
                                    <span className="sender-name">{getSender(user, selectedChat.users)}</span>
                                    <div className={`user-status ${otherUserOnline ? 'online' : 'offline'}`}>
                                        {otherUserOnline ? 'Online' : lastSeenTime}
                                    </div>
                                </div>
                                <div className="header-actions">
                                    <button className="search-msg-btn" onClick={() => setShowSearch(true)}>
                                        <FaSearch />
                                    </button>
                                    <ProfileModal user={getSenderFull(user, selectedChat.users)}>
                                        <button className="icon-btn"><FaEllipsisV /></button>
                                    </ProfileModal>
                                </div>
                            </div>
                        ) : (
                            <div className="chat-title-group">
                                {selectedChat.chatName.toUpperCase()}
                                <div style={{ display: 'flex', gap: '10px' }}>
                                    <button className="search-msg-btn" onClick={() => setShowSearch(true)}>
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

                    <div className="chat-body" style={{ position: 'relative' }}>
                        {showSearch && <MessageSearch chatId={selectedChat._id} closeSearch={() => setShowSearch(false)} />}
                        {loading ? (
                            <div className="loading-spinner">Loading...</div>
                        ) : (
                            <div className="messages-container">
                                <ScrollableChat
                                    messages={messages}
                                    onEdit={onEdit}
                                    onDeleteEveryone={onDeleteEveryone}
                                    onDeleteMe={onDeleteMe}
                                />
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
                                                <button onClick={confirmSendFile} className="send-btn">Send</button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="input-container">
                            {isTyping ? <div className="typing-indicator">Typing...</div> : <></>}

                            <div className="input-actions-bar">
                                <div className="emoji-container">
                                    <FaSmile
                                        className="action-icon"
                                        onClick={() => setShowEmoji(!showEmoji)}
                                    />
                                    {showEmoji && (
                                        <div className="emoji-picker-wrapper">
                                            <div className="emoji-picker-header">
                                                <button 
                                                    className="emoji-back-btn" 
                                                    onClick={() => setShowEmoji(false)}
                                                >
                                                    <FaArrowLeft /> Back
                                                </button>
                                            </div>
                                            <EmojiPicker onEmojiClick={onEmojiClick} theme="dark" />
                                        </div>
                                    )}
                                </div>

                                <label htmlFor="file-upload" className="file-upload-label">
                                    <FaPaperclip className="action-icon" />
                                </label>
                                <input
                                    id="file-upload"
                                    type="file"
                                    onChange={fileUploadHandler}
                                    style={{ display: "none" }}
                                />

                                <input
                                    className="message-input"
                                    placeholder={isEditMode ? "Edit message..." : "Enter a message.."}
                                    onChange={typingHandler}
                                    value={newMessage}
                                    onKeyDown={sendMessage}
                                />
                                {newMessage && (
                                    <button 
                                        className="send-message-btn" 
                                        onClick={sendMessage}
                                        title="Send message"
                                    >
                                        <FaPaperPlane />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </>
            ) : (
                <div className="no-chat-selected">
                    <p>Click on a user to start chatting</p>
                </div>
            )
            }
        </>
    );
};

export default SingleChat;
