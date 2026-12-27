import { profileAttributes } from "../../lib/profile.js";
import { t } from "../../lib/strings.js";

export default function AttributeGrid({ user, compact = false }) {
  return (
    <div className={`attribute-grid ${compact ? "compact" : ""}`}>
      {profileAttributes.map((attribute) => (
        <div key={attribute.key} className="attribute-pill">
          <span>{t(attribute.labelKey)}</span>
          <strong>{user[attribute.key] || "—"}</strong>
        </div>
      ))}
    </div>
  );
}
