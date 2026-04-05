import "./UserListItem.css";

const UserListItem = ({ user, handleFunction }) => {
    return (
        <div onClick={handleFunction} className="user-list-item">
            <img className="user-avatar" src={user.pic} alt={user.name} />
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
