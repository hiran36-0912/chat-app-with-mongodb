import { ChatState } from "../Context/ChatProvider";
import SideDrawer from "../components/miscellaneous/SideDrawer";
import MyChats from "../components/Chat/MyChats";
import ChatBox from "../components/Chat/ChatBox";
import { useState } from "react";
import "./ChatPage.css";

const ChatPage = () => {
    const { user } = ChatState();
    const [fetchAgain, setFetchAgain] = useState(false);
    const [showSearch, setShowSearch] = useState(false);

    return (
        <div className="chat-page-container">
            {user && <SideDrawer showSearch={showSearch} setShowSearch={setShowSearch} />}
            <div className="chat-layout">
                {user && <MyChats fetchAgain={fetchAgain} setShowSearch={setShowSearch} />}
                {user && (
                    <ChatBox fetchAgain={fetchAgain} setFetchAgain={setFetchAgain} />
                )}
            </div>
        </div>
    );
};

export default ChatPage;
