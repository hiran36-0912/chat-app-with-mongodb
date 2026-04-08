import { useState } from "react";
import { ChatState } from "../../Context/ChatProvider";
import { toast } from "react-toastify";
import axiosInstance from "../../config/axiosInstance";
import UserListItem from "../UserAvatar/UserListItem";
import UserBadgeItem from "../UserAvatar/UserBadgeItem";
import { FaArrowLeft } from "react-icons/fa";
import "./GroupChatModal.css";

const GroupChatModal = ({ children }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [groupChatName, setGroupChatName] = useState("");
    const [selectedUsers, setSelectedUsers] = useState([]);
    const [searchResult, setSearchResult] = useState([]);
    const [loading, setLoading] = useState(false);

    const { user, chats, setChats } = ChatState();

    const handleSearch = async (query) => {
        if (!query) return;

        try {
            setLoading(true);
            const config = {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                },
            };
            const { data } = await axiosInstance.get(`/api/user?search=${query}`, config);
            setLoading(false);
            setSearchResult(data);
        } catch (error) {
            toast.error("Failed to Load the Search Results", { theme: "dark" });
            setLoading(false);
        }
    };

    const handleSubmit = async () => {
        if (!groupChatName || selectedUsers.length < 2) {
            toast.warning("Please enter a name and select at least 2 users", { theme: "dark" });
            return;
        }

        try {
            const config = {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                },
            };

            const { data } = await axiosInstance.post(
                `/api/chat/group`,
                {
                    name: groupChatName,
                    users: JSON.stringify(selectedUsers.map((u) => u._id)),
                },
                config
            );

            setChats([data, ...chats]);
            setIsOpen(false);
            toast.success("New Group Chat Created!", { theme: "dark" });
        } catch (error) {
            toast.error(
                error.response && error.response.data
                    ? error.response.data.message || error.response.data
                    : "Failed to Create the Chat!",
                { theme: "dark" }
            );
        }
    };

    const handleDelete = (delUser) => {
        setSelectedUsers(selectedUsers.filter((sel) => sel._id !== delUser._id));
    };

    const handleGroup = (userToAdd) => {
        if (selectedUsers.includes(userToAdd)) {
            toast.warning("User already added", { theme: "dark" });
            return;
        }
        setSelectedUsers([...selectedUsers, userToAdd]);
    };

    return (
        <>
            <span onClick={() => setIsOpen(true)}>{children}</span>

            {isOpen && (
                <div className="modal-overlay">
                    <div className="modal-content glass-card pop-in">
                        <div className="modal-header">
                            <button className="close-modal" onClick={() => setIsOpen(false)}>
                                <FaArrowLeft /> Back
                            </button>
                            <h2>Create Group Chat</h2>
                        </div>

                        <div className="modal-body">
                            <input
                                placeholder="Chat Name"
                                className="modal-input"
                                onChange={(e) => setGroupChatName(e.target.value)}
                            />
                            <input
                                placeholder="Add Users eg: John, Piyush, Jane"
                                className="modal-input"
                                onChange={(e) => handleSearch(e.target.value)}
                            />

                            <div className="selected-users">
                                {selectedUsers.map((u) => (
                                    <UserBadgeItem
                                        key={u._id}
                                        user={u}
                                        handleFunction={() => handleDelete(u)}
                                    />
                                ))}
                            </div>

                            <div className="search-results-container">
                                {loading ? (
                                    <div>Loading...</div>
                                ) : (
                                    searchResult
                                        ?.slice(0, 4)
                                        .map((user) => (
                                            <UserListItem
                                                key={user._id}
                                                user={user}
                                                handleFunction={() => handleGroup(user)}
                                            />
                                        ))
                                )}
                            </div>
                        </div>

                        <div className="modal-footer">
                            <button className="create-chat-btn" onClick={handleSubmit}>
                                Create Chat
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default GroupChatModal;
