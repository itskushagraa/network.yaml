import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client.js";
import ForceGraph2D from "../components/graph/ForceGraph2D.jsx";
import UserCard from "../components/profile/UserCard.jsx";
import { t } from "../lib/strings.js";

export default function SearchPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [status, setStatus] = useState(t("srch_idle"));

  async function runSearch(event) {
    event.preventDefault();
    if (!query.trim()) {
      setStatus(t("srch_enter"));
      setUsers([]);
      return;
    }

    setStatus(t("srch_searching"));
    const startedAt = performance.now();

    try {
      const results = await api.searchUsers(query, 20);
      const elapsed = ((performance.now() - startedAt) / 1000).toFixed(2);
      setUsers(results);
      setStatus(results.length ? t("srch_results", results.length, elapsed) : t("srch_none"));
    } catch (error) {
      setStatus(error.message);
    }
  }

  return (
    <main className="search-page page-enter">
      <section className="search-command">
        <div>
          <p className="eyebrow">{t("srch_eyebrow")}</p>
          <h1>{t("srch_h1")}</h1>
        </div>
        <form onSubmit={runSearch}>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("srch_placeholder")}
          />
          <button type="submit">{t("nav_search")}</button>
        </form>
        <div className="command-meta">
          <span>{status}</span>
        </div>
      </section>

      {users.length > 0 && (
        <section className="graph-stage search-graph-stage">
          <ForceGraph2D
            users={users}
            onSelect={(selected) => {
              if (selected?.id) {
                navigate(`/profile/${selected.id}`);
              }
            }}
          />
        </section>
      )}

      <section className="results-grid">
        {users.map((user) => (
          <UserCard key={user.id} user={user} onClick={() => navigate(`/profile/${user.id}`)} />
        ))}
      </section>
    </main>
  );
}
