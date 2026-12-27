import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client.js";
import ForceGraph2D from "../components/graph/ForceGraph2D.jsx";
import { getStoredUserId } from "../lib/session.js";
import { t } from "../lib/strings.js";

export default function NetworkPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [relatedUsers, setRelatedUsers] = useState([]);
  const [status, setStatus] = useState(t("net_loading"));

  useEffect(() => {
    let ignore = false;

    async function loadNetwork() {
      const userId = getStoredUserId();
      if (!userId) {
        navigate("/");
        return;
      }

      try {
        const [profile, related] = await Promise.all([
          api.getUser(userId),
          api.relatedUsers(userId),
        ]);
        if (!ignore) {
          setUser(profile);
          setRelatedUsers(related);
          setStatus(related.length ? t("net_connections", related.length) : t("net_empty"));
        }
      } catch (error) {
        if (!ignore) {
          setStatus(error.message);
        }
      }
    }

    loadNetwork();
    return () => {
      ignore = true;
    };
  }, [navigate]);

  return (
    <main className="network-page page-enter">
      <section className="network-command">
        <p className="eyebrow">{t("net_eyebrow")}</p>
        <h1>{t("net_h1")}</h1>
        <p>{status}</p>
      </section>
      <section className="graph-stage network-graph-stage">
        {user ? (
          <ForceGraph2D
            centerUser={user}
            users={relatedUsers}
            onSelect={(selected) => {
              if (selected?.id) {
                navigate(`/profile/${selected.id}`);
              }
            }}
          />
        ) : (
          <div className="empty-state">{status}</div>
        )}
      </section>
    </main>
  );
}
