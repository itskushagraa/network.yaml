import { profileAttributes, sharedProfileAttributes, yamlKeyForAttribute } from "../../lib/profile.js";

export default function ConfigYamlCard({ user, viewerUser }) {
  const shared = viewerUser ? sharedProfileAttributes(viewerUser, user) : [];
  const rows = [
    ["name", user.name],
    ...profileAttributes.map(({ key, yamlKey }) => [yamlKey, user[key]]),
  ];
  // Pad every key to the same width so the values line up in one column.
  const keyWidth = Math.max(...rows.map(([key]) => key.length)) + 2;

  return (
    <pre className="yaml-card" aria-label={`${user.name}'s config.yaml`}>
      <span className="yaml-comment"># config.yaml</span>{"\n"}
      {rows.map(([key, value]) => (
        <span key={key}>
          <span className="yaml-key">{`${key}:`.padEnd(keyWidth)}</span>
          <span className="yaml-value">{value || "—"}</span>{"\n"}
        </span>
      ))}
      {viewerUser && (
        <>
          {"\n"}<span className="yaml-comment"># shared with you</span>{"\n"}
          <span className="yaml-key">matches:</span>{"\n"}
          {shared.length ? shared.map((key) => (
            <span key={key}>
              {"  - "}<span className="yaml-key">{yamlKeyForAttribute(key)}:</span>
              <span className="yaml-value"> {user[key]}</span>{"\n"}
            </span>
          )) : <span>  []{"\n"}</span>}
        </>
      )}
    </pre>
  );
}
