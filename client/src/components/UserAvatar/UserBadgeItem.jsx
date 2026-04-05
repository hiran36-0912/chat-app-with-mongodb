import { FaTimes } from "react-icons/fa";
import "./UserBadgeItem.css";

const UserBadgeItem = ({ user, handleFunction }) => {
    return (
        <div className="user-badge" onClick={handleFunction}>
            {user.name}
            <FaTimes className="close-badge" />
        </div>
    );
};

export default UserBadgeItem;
