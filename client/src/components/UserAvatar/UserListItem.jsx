import "./UserListItem.css";

const ENDPOINT = import.meta.env.MODE === "development" ? "http://localhost:5000" : "";

const UserListItem = ({ user, handleFunction }) => {
    const getPicUrl = (pic, name) => {
        const defaultIcon = "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg";
        if (!pic || pic === defaultIcon) {
            return `https://ui-avatars.com/api/?name=${encodeURIComponent(name || "User")}&background=10b981&color=fff&bold=true`;
        }
        if (pic.startsWith("http")) return pic;
        return `${ENDPOINT}${pic}`;
    };

    return (
        <div onClick={handleFunction} className="user-list-item">
            <img className="user-avatar" src={getPicUrl(user.pic, user.name)} alt={user.name} />
            <div className="user-info">
                <p className="user-name">{user.name}</p>
                <p className="user-email">
                    <b>Email : </b>
                    {user.email}
                </p>
            </div>
        </div>
    );
};

export default UserListItem;
