import { initials } from "../../lib/format.js";

export default function Avatar({ user, large = false }) {
  return <div className={`avatar ${large ? "large" : ""}`}>{initials(user.name ?? "LB")}</div>;
}
