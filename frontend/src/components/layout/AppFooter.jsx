import { useEffect, useState } from "react";
import { api } from "../../api/client.js";
import { t } from "../../lib/strings.js";

export default function AppFooter() {
  const [healthy, setHealthy] = useState(true);

  useEffect(() => {
    let ignore = false;

    api.health()
      .then((result) => {
        if (!ignore) {
          setHealthy(Boolean(result?.ok ?? result?.storage?.clusterReachable ?? true));
        }
      })
      .catch(() => {
        if (!ignore) {
          setHealthy(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <footer className="app-footer">
      <span className={`status-dot ${healthy ? "ok" : "bad"}`} />
      <span>{healthy ? t("footer_ok") : t("footer_bad")}</span>
    </footer>
  );
}
