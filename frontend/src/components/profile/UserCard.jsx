import AttributeGrid from "./AttributeGrid.jsx";
import Avatar from "./Avatar.jsx";

export default function UserCard({ user, onClick }) {
  return (
    <button className="user-card" type="button" onClick={onClick}>
      <div className="user-card-header">
        <Avatar user={user} />
        <div>
          <strong>{user.name}</strong>
          <span>{user.role}</span>
        </div>
      </div>
      <AttributeGrid user={user} compact />
    </button>
  );
}
