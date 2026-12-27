import { Navigate } from "react-router-dom";
import { getStoredUserId } from "../lib/session.js";
import { t } from "../lib/strings.js";

export default function LandingPage() {
  if (getStoredUserId()) {
    return <Navigate to="/network" replace />;
  }

  return (
    <main className="entry-page page-enter">
      <section className="entry-card">
        <p className="eyebrow">{t("land_eyebrow")}</p>
        <h1>{t("land_h1")}</h1>
        <p className="lede">{t("land_lede")}</p>
      </section>
    </main>
  );
}
