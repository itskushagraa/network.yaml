import { Link, useLocation } from "react-router-dom";
import { getStoredUserId } from "../../lib/session.js";
import { t } from "../../lib/strings.js";
import AppFooter from "./AppFooter.jsx";

export default function Shell({ children }) {
  const location = useLocation();
  const hasSession = Boolean(getStoredUserId());
  const showNav = ["/network", "/search"].includes(location.pathname)
    || location.pathname.startsWith("/profile/");

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/">network.yaml</Link>
        <div className="topbar-right">
          {showNav && (
            <nav>
              <Link to="/search">{t("nav_search")}</Link>
              <Link to={hasSession ? "/network" : "/"}>{t("nav_network")}</Link>
            </nav>
          )}
        </div>
      </header>
      {children}
      <AppFooter />
    </div>
  );
}
