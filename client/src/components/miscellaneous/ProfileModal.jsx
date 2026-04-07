import { useState, useRef } from "react";
import "./ProfileModal.css";
import { FaArrowLeft, FaCamera } from "react-icons/fa";
import { ChatState } from "../../Context/ChatProvider";
import { toast } from "react-toastify";
import axios from "axios";

const ENDPOINT = `http://${window.location.hostname}:5000`;

const ProfileModal = ({ user: modalUser, children }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const { user, setUser } = ChatState();
    const fileInputRef = useRef(null);

    const getPicUrl = (pic) => {
        if (!pic) return "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg";
        if (pic.startsWith("http")) return pic;
        return `${ENDPOINT}${pic}`;
    };

    const handleImageClick = () => {
        if (modalUser._id === user._id) {
            fileInputRef.current.click();
        }
    };

    const handleImageChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!file.type.startsWith("image/")) {
            toast.error("Please Select an Image file", { theme: "dark" });
            return;
        }

        const formData = new FormData();
        formData.append("file", file);

        try {
            setLoading(true);
            const config = {
                headers: {
                    "Content-Type": "multipart/form-data",
                    Authorization: `Bearer ${user.token}`,
                },
            };

            // 1. Upload to server
            const { data: fileUrl } = await axios.post("/api/upload", formData, config);

            // 2. Update user profile in DB
            const { data: updatedUser } = await axios.put(
                "/api/user/profile",
                { pic: fileUrl },
                {
                    headers: {
                        Authorization: `Bearer ${user.token}`,
                    },
                }
            );

            // 3. Update State & LocalStorage
            setUser(updatedUser);
            localStorage.setItem("userInfo", JSON.stringify(updatedUser));
            
            toast.success("Profile Picture Updated!", { theme: "dark" });
            setLoading(false);
        } catch (error) {
            toast.error("Failed to update profile picture", { theme: "dark" });
            setLoading(false);
        }
    };

    return (
        <>
            {children ? (
                <span onClick={() => setIsOpen(true)}>{children}</span>
            ) : (
                <span onClick={() => setIsOpen(true)} className="profile-trigger">
                    <i className="fas fa-eye"></i>
                </span>
            )}

            {isOpen && (
                <div className="profile-modal-overlay">
                    <div className="profile-modal-content">
                        <div className="profile-modal-header">
                            <h2>{user.name}</h2>
                            <button className="close-modal-btn" onClick={() => setIsOpen(false)}>
                                <FaArrowLeft />
                            </button>
                        </div>
                        <div className="profile-modal-body">
                            <div className="profile-img-container" onClick={handleImageClick}>
                                <img
                                    src={getPicUrl(modalUser.pic)}
                                    alt={modalUser.name}
                                    className="profile-modal-img"
                                />
                                {modalUser._id === user._id && (
                                    <div className="profile-img-overlay">
                                        <FaCamera />
                                        <span>Change</span>
                                    </div>
                                )}
                                {loading && (
                                    <div className="profile-img-loading">
                                        <div className="spinner-small"></div>
                                    </div>
                                )}
                            </div>
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleImageChange}
                                style={{ display: "none" }}
                                accept="image/*"
                            />
                            <h3 className="profile-email">Email: {modalUser.email}</h3>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default ProfileModal;
