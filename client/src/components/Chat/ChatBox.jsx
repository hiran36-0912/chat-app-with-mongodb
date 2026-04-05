import { ChatState } from "../../Context/ChatProvider";
import SingleChat from "./SingleChat";
import "./ChatBox.css";

const ChatBox = ({ fetchAgain, setFetchAgain }) => {
    const { selectedChat } = ChatState();

    return (
        <div
            className={`chat-box-container ${selectedChat ? "" : "hidden-mobile"}`}
        >
            <SingleChat fetchAgain={fetchAgain} setFetchAgain={setFetchAgain} />
        </div>
    );
};

export default ChatBox;
