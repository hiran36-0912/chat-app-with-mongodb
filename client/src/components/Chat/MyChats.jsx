import { useEffect, useState } from "react";
import { ChatState } from "../../Context/ChatProvider";
import { toast } from "react-toastify";
import axios from "axios";
import { FaPlus } from "react-icons/fa";
import GroupChatModal from "../miscellaneous/GroupChatModal";
import { getSender } from "../../config/ChatLogics";
import "./MyChats.css";

const MyChats = ({ fetchAgain, setShowSearch }) => {
    const [loggedUser, setLoggedUser] = useState();
    const { selectedChat, setSelectedChat, user, chats, setChats } = ChatState();

    const fetchChats = async () => {
        try {
            const config = {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                },
            };

            const { data } = await axios.get("/api/chat", config);
            setChats(data);
        } catch (error) {
            toast.error("Failed to Load the chats", { theme: "dark" });
        }
    };

    useEffect(() => {
        setLoggedUser(JSON.parse(localStorage.getItem("userInfo")));
        fetchChats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fetchAgain]);

    return (
        <div className={`my-chats-container ${selectedChat ? "hidden-mobile" : ""}`}>
            <div className="my-chats-header">
                <h2>My Chats</h2>
                <div className="btn-group">
                    <button
                        className="new-chat-btn"
                        onClick={() => setShowSearch(true)}
                    >
                        <FaPlus /> New Chat
                    </button>
                    <GroupChatModal>
                        <button className="new-group-btn">
                            <FaPlus /> New Group
                        </button>
                    </GroupChatModal>
                </div>
            </div>

            <div className="chats-list">
                {chats ? (
                    chats.length > 0 ? (
                        chats.map((chat) => (
                            <div
                                onClick={() => setSelectedChat(chat)}
                                className={`chat-item ${selectedChat === chat ? "selected" : ""}`}
                                key={chat._id}
                            >
                                <div className="chat-item-content">
                                    <p className="chat-name">
                                        {!chat.isGroupChat
                                            ? getSender(loggedUser, chat.users)
                                            : chat.chatName}
                                    </p>
                                    {chat.latestMessage && (
                                        <p className="latest-message">
                                            <b>{chat.latestMessage.sender.name} : </b>
                                            {chat.latestMessage.content.length > 50
                                                ? chat.latestMessage.content.substring(0, 51) + "..."
                                                : chat.latestMessage.content}
                                        </p>
                                    )}
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="no-chats">
                            <p>No chats yet.</p>
                            <p>Click &quot;Search Users&quot; to find friends!</p>
                        </div>
                    )
                ) : (
                    <div className="loading-chats">Loading...</div>
                )}
            </div>
        </div>
    );
};

export default MyChats;
