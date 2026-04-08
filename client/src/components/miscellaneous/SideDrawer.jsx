import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChatState } from "../../Context/ChatProvider";
import { toast } from "react-toastify";
import axiosInstance from "../../config/axiosInstance";
import { FaSearch, FaBell, FaChevronDown, FaArrowLeft } from "react-icons/fa";
import UserListItem from "../UserAvatar/UserListItem";
import ProfileModal from "./ProfileModal";
import "./SideDrawer.css";

const SideDrawer = ({ showSearch, setShowSearch }) => {
    const [search, setSearch] = useState("");
    const [searchResult, setSearchResult] = useState([]);
    const [loading, setLoading] = useState(false);
    const [loadingChat, setLoadingChat] = useState(false);
    const [showProfile, setShowProfile] = useState(false);

    const {
        user,
        setSelectedChat,
        chats,
        setChats,
        notification
    } = ChatState();

    const navigate = useNavigate();

    const logoutHandler = () => {
        localStorage.removeItem("userInfo");
        navigate("/");
    };

    const handleSearch = async () => {
        if (!search) {
            toast.warning("Please Enter something in search", { theme: "dark" });
            return;
        }

        try {
            setLoading(true);
            const config = {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                },
            };

            const { data } = await axiosInstance.get(`/api/user?search=${search}`, config);
            setLoading(false);
            setSearchResult(data);
        } catch (error) {
            toast.error("Error Occured!", { theme: "dark" });
            setLoading(false);
        }
    };

    const accessChat = async (userId) => {
        try {
            setLoadingChat(true);
            const config = {
                headers: {
                    "Content-type": "application/json",
                    Authorization: `Bearer ${user.token}`,
                },
            };
            const { data } = await axiosInstance.post(`/api/chat`, { userId }, config);

            if (!chats.find((c) => c._id === data._id)) setChats([data, ...chats]);
            setSelectedChat(data);
            setLoadingChat(false);
            setShowSearch(false);
        } catch (error) {
            toast.error("Error fetching the chat", { theme: "dark" });
            setLoadingChat(false);
        }
    };

    const getPicUrl = (pic, name) => {
        const defaultIcon = "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg";
        const ENDPOINT = import.meta.env.MODE === "development" ? "http://localhost:5000" : "";
        if (!pic || pic === defaultIcon) {
            return `https://ui-avatars.com/api/?name=${encodeURIComponent(name || "User")}&background=10b981&color=fff&bold=true`;
        }
        if (pic.startsWith("http")) return pic;
        return `${ENDPOINT}${pic}`;
    };

    return (
        <>
            <div className="header-container">
                <button
                    className="search-btn"
                    onClick={() => setShowSearch(!showSearch)}
                >
                    <FaSearch />
                    <span className="search-text">Search Users to Chat</span>
                </button>

                <div className="header-title">Talk-A-Tive</div>

                <div className="header-menu">
                    <div className="notification-icon">
                        <FaBell />
                        {notification.length > 0 && (
                            <span className="badge">{notification.length}</span>
                        )}
                    </div>

                    <div className="profile-menu" onClick={() => setShowProfile(!showProfile)}>
                        <img src={getPicUrl(user.pic, user.name)} alt={user.name} className="avatar-sm" />
                        <FaChevronDown />

                        {showProfile && (
                            <div className="dropdown-menu" onClick={(e) => e.stopPropagation()}>
                                <ProfileModal user={user}>
                                    <div className="dropdown-item">
                                        My Profile
                                    </div>
                                </ProfileModal>
                                <div className="dropdown-item" onClick={logoutHandler}>Logout</div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {showSearch && (
                <div className="search-drawer">
                    <div className="drawer-header">
                        <h3>Search Users</h3>
                        <button className="close-btn" onClick={() => setShowSearch(false)}>
                            <FaArrowLeft />
                        </button>
                    </div>
                    <div className="drawer-body">
                        <div className="search-box">
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by name or email"
                            />
                            <button onClick={handleSearch}>Go</button>
                        </div>

                        {loading ? (
                            <div>Loading...</div>
                        ) : (
                            searchResult?.map((user) => (
                                <UserListItem
                                    key={user._id}
                                    user={user}
                                    handleFunction={() => accessChat(user._id)}
                                />
                            ))
                        )}
                        {loadingChat && <div>Loading Chat...</div>}
                    </div>
                </div>
            )}
        </>
    );
};

export default SideDrawer;
