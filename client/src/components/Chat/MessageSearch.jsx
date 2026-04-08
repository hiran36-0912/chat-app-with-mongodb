import { FaSearch, FaArrowLeft } from "react-icons/fa";
import { useState } from "react";
import axiosInstance from "../../config/axiosInstance";
import { ChatState } from "../../Context/ChatProvider";
import "./MessageSearch.css";


const MessageSearch = ({ chatId, closeSearch }) => {
    const [keyword, setKeyword] = useState("");
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const { user } = ChatState();

    const handleSearch = async () => {
        if (!keyword) return;
        setLoading(true);
        try {
            const config = {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                },
            };
            const { data } = await axiosInstance.get(
                `/api/message/search?chatId=${chatId}&keyword=${keyword}`,
                config
            );
            setResults(data);
            setLoading(false);
        } catch (error) {
            console.error("Search failed", error);
            setLoading(false);
        }
    };

    return (
        <div className="message-search-container">
            <div className="search-header">
                <input
                    placeholder="Search in chat..."
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                />
                <button onClick={handleSearch} className="search-btn"><FaSearch /></button>
                <button onClick={closeSearch} className="search-close-btn" title="Go Back"><FaArrowLeft /></button>
            </div>
            <div className="search-results">
                {loading ? <div>Searching...</div> : (
                    results.map((m) => (
                        <div key={m._id} className="search-result-item">
                            <span className="sender-name">{m.sender.name}: </span>
                            <span className="content">{m.content}</span>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default MessageSearch;
