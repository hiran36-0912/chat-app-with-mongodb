import { useState } from "react";
import "./ProfileModal.css";
import { FaTimes, FaArrowLeft } from "react-icons/fa";

const ProfileModal = ({ user, children }) => {
    const [isOpen, setIsOpen] = useState(false);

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
                            <img
                                src={user.pic}
                                alt={user.name}
                                className="profile-modal-img"
                            />
                            <h3 className="profile-email">Email: {user.email}</h3>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default ProfileModal;
