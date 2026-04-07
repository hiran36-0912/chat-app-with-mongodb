import React from "react";
import ScrollableFeed from "react-scrollable-feed";
import {
    isLastMessage,
    isSameSender,
    isSameSenderMargin,
    isSameUser,
} from "../../config/ChatLogics";
import { useState } from "react";
import { ChatState } from "../../Context/ChatProvider";
import { FaFileAlt, FaDownload, FaChevronDown } from "react-icons/fa";

const ENDPOINT = `http://${window.location.hostname}:5000`;

const ScrollableChat = ({ messages, onEdit, onDeleteEveryone, onDeleteMe }) => {
    const { user } = ChatState();
    const [selectedMenu, setSelectedMenu] = useState(null);

    const getPicUrl = (pic) => {
        if (!pic) return "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg";
        if (pic.startsWith("http")) return pic;
        return `${ENDPOINT}${pic}`;
    };

    const toggleMenu = (id) => {
        if (selectedMenu === id) setSelectedMenu(null);
        else setSelectedMenu(id);
    };

    return (
        <ScrollableFeed>
            {messages &&
                messages.map((m, i) => (
                    <div style={{ display: "flex", position: "relative" }} key={m._id} className="message-row">
                        {(isSameSender(messages, m, i, user._id) ||
                            isLastMessage(messages, i, user._id)) && (
                                <div
                                    style={{
                                        width: "32px",
                                        height: "32px",
                                        borderRadius: "10px",
                                        background: `url(${getPicUrl(m.sender.pic)}) center/cover`,
                                        marginRight: "8px",
                                        marginTop: "4px",
                                        border: "1px solid var(--glass-border)"
                                    }}
                                    title={m.sender.name}
                                />
                            )}

                        <div
                            className={`message-bubble ${m.sender._id === user._id ? "own-message" : "other-message"}`}
                            style={{
                                marginLeft: isSameSenderMargin(messages, m, i, user._id),
                                marginTop: isSameUser(messages, m, i, user._id) ? 4 : 12,
                                opacity: m.isDeletedEveryone ? 0.6 : 1
                            }}
                        >
                            {!m.isDeletedEveryone && (
                                <div className="message-options-trigger" onClick={() => toggleMenu(m._id)}>
                                    <FaChevronDown />
                                </div>
                            )}

                            {selectedMenu === m._id && (
                                <div className="message-dropdown">
                                    {m.sender._id === user._id && !m.fileUrl && (
                                        <div className="dropdown-item" onClick={() => { onEdit(m); setSelectedMenu(null); }}>Edit</div>
                                    )}
                                    {m.sender._id === user._id && (
                                        <div className="dropdown-item delete-everyone" onClick={() => { onDeleteEveryone(m._id); setSelectedMenu(null); }}>Delete for everyone</div>
                                    )}
                                    <div className="dropdown-item" onClick={() => { onDeleteMe(m._id); setSelectedMenu(null); }}>Delete for me</div>
                                </div>
                            )}

                            {m.isDeletedEveryone ? (
                                <span style={{ fontStyle: "italic", fontSize: "14px", color: "var(--text-secondary)" }}>
                                    🚫 This message was deleted
                                </span>
                            ) : m.fileUrl ? (
                                <div className="message-media-content">
                                    {m.fileType === "image" ? (
                                        <a href={getPicUrl(m.fileUrl)} target="_blank" rel="noreferrer">
                                            <img
                                                src={getPicUrl(m.fileUrl)}
                                                alt="sent media"
                                                style={{
                                                    maxWidth: "100%",
                                                    maxHeight: "350px",
                                                    borderRadius: "12px",
                                                    display: "block",
                                                    objectFit: "contain"
                                                }}
                                            />
                                        </a>
                                    ) : (
                                        <div className="file-attachment">
                                            <div className="file-info">
                                                <FaFileAlt style={{ marginRight: "10px", fontSize: "24px", color: "#6366f1" }} />
                                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                    <span style={{ fontSize: "14px", fontWeight: "600", wordBreak: "break-all" }}>
                                                        {m.fileUrl.split("-").slice(1).join("-") || "Document"}
                                                    </span>
                                                    <a
                                                        href={getPicUrl(m.fileUrl)}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="download-link"
                                                        style={{ fontSize: "12px", marginTop: "4px" }}
                                                    >
                                                        <FaDownload style={{ fontSize: "10px", marginRight: "4px" }} /> Download
                                                    </a>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <span style={{ whiteSpace: "pre-wrap" }}>
                                    {m.content}
                                    {m.isEdited && <span style={{ fontSize: "10px", marginLeft: "8px", opacity: 0.7 }}>(edited)</span>}
                                </span>
                            )}
                            {m.sender._id === user._id && !m.isDeletedEveryone && (
                                <span style={{ fontSize: "11px", position: "relative", float: "right", marginTop: "12px", marginLeft: "12px" }}>
                                    {m.readBy?.length > 0 ? (
                                        <span style={{ color: "#38bdf8" }} title="Seen">✓✓</span>
                                    ) : m.deliveredTo?.length > 0 ? (
                                        <span style={{ color: "#94a3b8" }} title="Delivered">✓✓</span>
                                    ) : (
                                        <span style={{ color: "#94a3b8" }} title="Sent">✓</span>
                                    )}
                                </span>
                            )}
                            <div style={{ clear: "both" }}></div>
                        </div>
                    </div>
                ))
            }
        </ScrollableFeed >
    );
};

export default React.memo(ScrollableChat);
