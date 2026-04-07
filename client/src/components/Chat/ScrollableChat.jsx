import React, { useState } from "react";
import ScrollableFeed from "react-scrollable-feed";
import {
    isLastMessage,
    isSameSender,
    isSameSenderMargin,
    isSameUser,
} from "../../config/ChatLogics";
import { ChatState } from "../../Context/ChatProvider";
import { FaFileAlt, FaDownload, FaChevronDown } from "react-icons/fa";

const ENDPOINT = import.meta.env.MODE === "development" ? "http://localhost:5000" : "";

const getPicUrl = (pic, name) => {
    const defaultIcon = "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg";
    if (!pic || pic === defaultIcon) {
        return `https://ui-avatars.com/api/?name=${encodeURIComponent(name || "User")}&background=10b981&color=fff&bold=true`;
    }
    if (pic.startsWith("http")) return pic;
    return `${ENDPOINT}${pic}`;
};

const formatMessageTime = (dateStr) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const formatDateSeparator = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now.setHours(0,0,0,0) - date.setHours(0,0,0,0)) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    return new Date(dateStr).toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
};

const isSameDay = (d1, d2) => {
    const a = new Date(d1), b = new Date(d2);
    return a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate();
};

const ScrollableChat = ({ messages, onEdit, onDeleteEveryone, onDeleteMe }) => {
    const { user } = ChatState();
    const [selectedMenu, setSelectedMenu] = useState(null);

    const toggleMenu = (id) => setSelectedMenu((prev) => prev === id ? null : id);

    return (
        <ScrollableFeed>
            {messages && messages.map((m, i) => {
                const isOwn = m.sender._id === user._id;

                // Date separator
                const showDateSep = i === 0 || !isSameDay(messages[i - 1].createdAt, m.createdAt);

                return (
                    <React.Fragment key={m._id}>
                        {/* ── Date Separator ────────────────────────────── */}
                        {showDateSep && (
                            <div className="date-separator">
                                <span>{formatDateSeparator(m.createdAt)}</span>
                            </div>
                        )}

                        {/* ── Message Row ───────────────────────────────── */}
                        <div style={{ display: "flex", position: "relative" }} className="message-row">
                            {/* Sender avatar (only on last in sequence) */}
                            {(isSameSender(messages, m, i, user._id) || isLastMessage(messages, i, user._id)) && (
                                <div
                                    style={{
                                        width: "32px",
                                        height: "32px",
                                        borderRadius: "10px",
                                        background: `url(${getPicUrl(m.sender.pic, m.sender.name)}) center/cover`,
                                        marginRight: "8px",
                                        marginTop: "4px",
                                        border: "1px solid var(--glass-border)",
                                        flexShrink: 0,
                                    }}
                                    title={m.sender.name}
                                />
                            )}

                            <div
                                className={`message-bubble ${isOwn ? "own-message" : "other-message"}`}
                                style={{
                                    marginLeft: isSameSenderMargin(messages, m, i, user._id),
                                    marginTop: isSameUser(messages, m, i, user._id) ? 4 : 12,
                                    opacity: m.isDeletedEveryone ? 0.6 : 1,
                                }}
                            >
                                {/* Options trigger */}
                                {!m.isDeletedEveryone && (
                                    <div className="message-options-trigger" onClick={() => toggleMenu(m._id)}>
                                        <FaChevronDown />
                                    </div>
                                )}

                                {/* Dropdown */}
                                {selectedMenu === m._id && (
                                    <div className="message-dropdown">
                                        {isOwn && !m.fileUrl && (
                                            <div className="dropdown-item" onClick={() => { onEdit(m); setSelectedMenu(null); }}>
                                                ✏️ Edit
                                            </div>
                                        )}
                                        {isOwn && (
                                            <div className="dropdown-item delete-everyone" onClick={() => { onDeleteEveryone(m._id); setSelectedMenu(null); }}>
                                                🗑️ Delete for everyone
                                            </div>
                                        )}
                                        <div className="dropdown-item" onClick={() => { onDeleteMe(m._id); setSelectedMenu(null); }}>
                                            🗑️ Delete for me
                                        </div>
                                    </div>
                                )}

                                {/* Message Content */}
                                {m.isDeletedEveryone ? (
                                    <span className="deleted-message-text">🚫 This message was deleted</span>
                                ) : m.fileUrl ? (
                                    <div className="message-media-content">
                                        {m.fileType === "image" ? (
                                            <a href={getPicUrl(m.fileUrl)} target="_blank" rel="noreferrer">
                                                <img
                                                    src={getPicUrl(m.fileUrl)}
                                                    alt="sent media"
                                                    style={{ maxWidth: "100%", maxHeight: "350px", borderRadius: "12px", display: "block", objectFit: "contain" }}
                                                />
                                            </a>
                                        ) : (
                                            <div className="file-attachment">
                                                <div className="file-info">
                                                    <FaFileAlt style={{ marginRight: "10px", fontSize: "24px", color: "#6366f1" }} />
                                                    <div style={{ display: "flex", flexDirection: "column" }}>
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
                                        {m.isEdited && <span className="edited-label">(edited)</span>}
                                    </span>
                                )}

                                {/* Footer: time + receipt */}
                                <div className="message-footer">
                                    <span className="message-time">{formatMessageTime(m.createdAt)}</span>
                                    {isOwn && !m.isDeletedEveryone && (
                                        <span className="read-receipt">
                                            {m.readBy?.length > 0 ? (
                                                <span style={{ color: "#38bdf8" }} title="Seen">✓✓</span>
                                            ) : m.deliveredTo?.length > 0 ? (
                                                <span style={{ color: "#94a3b8" }} title="Delivered">✓✓</span>
                                            ) : (
                                                <span style={{ color: "#94a3b8" }} title="Sent">✓</span>
                                            )}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </React.Fragment>
                );
            })}
        </ScrollableFeed>
    );
};

export default React.memo(ScrollableChat);
