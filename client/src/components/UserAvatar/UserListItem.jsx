const ENDPOINT = `http://${window.location.hostname}:5000`;

const UserListItem = ({ user, handleFunction }) => {
    const getPicUrl = (pic) => {
        if (!pic) return "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg";
        if (pic.startsWith("http")) return pic;
        return `${ENDPOINT}${pic}`;
    };

    return (
        <div onClick={handleFunction} className="user-list-item">
            <img className="user-avatar" src={getPicUrl(user.pic)} alt={user.name} />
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
