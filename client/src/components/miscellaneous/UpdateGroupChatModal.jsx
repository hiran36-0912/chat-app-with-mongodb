import { useState } from "react";
import { ChatState } from "../../Context/ChatProvider";
import { toast } from "react-toastify";
import axiosInstance from "../../config/axiosInstance";
import UserBadgeItem from "../UserAvatar/UserBadgeItem";
import UserListItem from "../UserAvatar/UserListItem";
import { FaEye, FaArrowLeft } from "react-icons/fa";
import "./GroupChatModal.css"; // Reuse CSS

const UpdateGroupChatModal = ({ fetchAgain, setFetchAgain, fetchMessages }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [groupChatName, setGroupChatName] = useState("");
    const [searchResult, setSearchResult] = useState([]);
    const [loading, setLoading] = useState(false);
    const [renameloading, setRenameloading] = useState(false);

    const { selectedChat, setSelectedChat, user } = ChatState();

    const handleRemove = async (user1) => {
        if (selectedChat.groupAdmin._id !== user._id && user1._id !== user._id) {
            toast.error("Only Admin can remove someone!", { theme: "dark" });
            return;
        }

        try {
            setLoading(true);
            const config = {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                },
            };
            const { data } = await axiosInstance.put(
                `/api/chat/groupremove`,
                {
                    chatId: selectedChat._id,
                    userId: user1._id,
                },
                config
            );

            user1._id === user._id ? setSelectedChat() : setSelectedChat(data);
            setFetchAgain(!fetchAgain);
            fetchMessages();
            setLoading(false);
        } catch (error) {
            toast.error(error.response.data.message, { theme: "dark" });
            setLoading(false);
        }
    };

    const handleAddUser = async (user1) => {
        if (selectedChat.users.find((u) => u._id === user1._id)) {
            toast.error("User Already in group!", { theme: "dark" });
            return;
        }

        if (selectedChat.groupAdmin._id !== user._id) {
            toast.error("Only Admin can add someone!", { theme: "dark" });
            return;
        }

        try {
            setLoading(true);
            const config = {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                },
            };
            const { data } = await axiosInstance.put(
                `/api/chat/groupadd`,
                {
                    chatId: selectedChat._id,
                    userId: user1._id,
                },
                config
            );

            setSelectedChat(data);
            setFetchAgain(!fetchAgain);
            setLoading(false);
        } catch (error) {
            toast.error(error.response.data.message, { theme: "dark" });
            setLoading(false);
        }
    };

    const handleRename = async () => {
        if (!groupChatName) return;

        try {
            setRenameloading(true);
            const config = {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                },
            };
            const { data } = await axiosInstance.put(
                `/api/chat/rename`,
                {
                    chatId: selectedChat._id,
                    chatName: groupChatName,
                },
                config
            );

            setSelectedChat(data);
            setFetchAgain(!fetchAgain);
            setRenameloading(false);
        } catch (error) {
            toast.error(error.response.data.message, { theme: "dark" });
            setRenameloading(false);
        }
        setGroupChatName("");
    };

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

    return (
        <>
            <button className="icon-btn" onClick={() => setIsOpen(true)}>
                <FaEye />
            </button>

            {isOpen && (
                <div className="modal-overlay" onClick={() => setIsOpen(false)}>
                    <div className="modal-content glass-card pop-in" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <button className="close-modal" onClick={() => setIsOpen(false)}>
                                <FaArrowLeft /> Back
                            </button>
                            <h2>{selectedChat.chatName}</h2>
                        </div>

                        <div className="modal-body">
                            <div className="selected-users">
                                {selectedChat.users.map((u) => (
                                    <UserBadgeItem
                                        key={u._id}
                                        user={u}
                                        handleFunction={() => handleRemove(u)}
                                    />
                                ))}
                            </div>

                            <div className="rename-group">
                                <input
                                    placeholder="Chat Name"
                                    className="modal-input"
                                    value={groupChatName}
                                    onChange={(e) => setGroupChatName(e.target.value)}
                                />
                                <button onClick={handleRename} disabled={renameloading}>
                                    Update
                                </button>
                            </div>

                            <input
                                placeholder="Add User to group"
                                className="modal-input"
                                onChange={(e) => handleSearch(e.target.value)}
                            />
                            <div className="search-results-container">
                                {loading ? (
                                    <div className="loading-spinner">Loading...</div>
                                ) : (
                                    searchResult?.map((user) => (
                                        <UserListItem
                                            key={user._id}
                                            user={user}
                                            handleFunction={() => handleAddUser(user)}
                                        />
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="modal-footer">
                            <button className="leave-group-btn" onClick={() => handleRemove(user)}>
                                Leave Group
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default UpdateGroupChatModal;
