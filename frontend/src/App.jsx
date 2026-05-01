import { useEffect, useState } from "react";
import "./styles.css";

const apiBaseUrl = "/backend";

function App() {
  const [status, setStatus] = useState({ state: "loading", data: null, error: null });
  const [query, setQuery] = useState("sample");
  const [records, setRecords] = useState([]);
  const [seedMessage, setSeedMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadStatus() {
      try {
        const [healthResponse, searchResponse] = await Promise.all([
          fetch(`${apiBaseUrl}/health`, { signal: controller.signal }),
          fetch(`${apiBaseUrl}/api/search?q=sample`, { signal: controller.signal }),
        ]);

        if (!healthResponse.ok || !searchResponse.ok) {
          throw new Error("Backend health or search endpoint failed.");
        }

        const healthData = await healthResponse.json();
        const searchData = await searchResponse.json();

        setStatus({ state: "ready", data: healthData, error: null });
        setRecords(searchData.records);
      } catch (error) {
        if (error.name !== "AbortError") {
          setStatus({ state: "error", data: null, error: error.message });
        }
      }
    }

    loadStatus();

    return () => controller.abort();
  }, []);

  async function runSearch(event) {
    event.preventDefault();

    try {
      const response = await fetch(
        `${apiBaseUrl}/api/search?q=${encodeURIComponent(query)}`,
      );

      if (!response.ok) {
        throw new Error(`Search failed with ${response.status}`);
      }

      const data = await response.json();
      setRecords(data.records);
      setStatus((current) => ({ ...current, state: "ready", error: null }));
    } catch (error) {
      setStatus({ state: "error", data: null, error: error.message });
    }
  }

  async function seedRecords() {
    setSeedMessage("Seeding records...");

    try {
      const response = await fetch(`${apiBaseUrl}/api/seed`, { method: "POST" });

      if (!response.ok) {
        throw new Error(`Seed failed with ${response.status}`);
      }

      const data = await response.json();
      setSeedMessage(`Seeded ${data.indexed} records into ${data.backend}.`);
      setQuery("sample");
      const searchResponse = await fetch(`${apiBaseUrl}/api/search?q=sample`);
      const searchData = await searchResponse.json();
      setRecords(searchData.records);
    } catch (error) {
      setSeedMessage(error.message);
    }
  }

  const storage = status.data?.storage;

  return (
    <main className="page-shell">
      <section className="hero-card">
        <p className="eyebrow">React + FastAPI + Elastic</p>
        <h1>Hackathon deploy template</h1>
        <p className="lede">
          A neutral baseline where Vercel serves the frontend and backend while
          Elastic stores and searches flexible JSON records.
        </p>

        <div className="status-panel">
          <div>
            <span className={`status-dot status-${status.state}`} />
            <strong>Backend connection</strong>
          </div>
          {status.state === "loading" && <p>Checking FastAPI and search...</p>}
          {status.state === "ready" && (
            <p>
              Storage backend: <code>{storage?.backend}</code>
              {storage?.index ? (
                <>
                  {" "}
                  index: <code>{storage.index}</code>
                </>
              ) : null}
            </p>
          )}
          {status.state === "error" && (
            <p>
              Could not reach the backend. Check that the FastAPI service is
              mounted at <code>/backend</code>. Error: {status.error}
            </p>
          )}
        </div>

        <form className="search-panel" onSubmit={runSearch}>
          <label htmlFor="search">Search records</label>
          <div>
            <input
              id="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search flexible JSON records"
            />
            <button type="submit">Search</button>
          </div>
        </form>

        <div className="status-panel">
          <div>
            <span className="status-dot status-ready" />
            <strong>Seed data</strong>
          </div>
          <p>
            <button className="inline-button" type="button" onClick={seedRecords}>
              Seed sample records
            </button>
            {seedMessage ? ` ${seedMessage}` : " Adds generic demo records for validating search."}
          </p>
        </div>

        <div className="records-grid" aria-label="Search records">
          {records.map((record) => (
            <article key={record.id}>
              <span>{record.type ?? "record"}</span>
              <h2>{record.title ?? record.id}</h2>
              <p>{record.description ?? JSON.stringify(record.data)}</p>
            </article>
          ))}
        </div>

        <div className="architecture-grid" aria-label="Architecture overview">
          <article>
            <span>01</span>
            <h2>Frontend</h2>
            <p>React app built by Vite and mounted at the root path on Vercel.</p>
          </article>
          <article>
            <span>02</span>
            <h2>Backend</h2>
            <p>FastAPI service mounted at /backend through Vercel Services.</p>
          </article>
          <article>
            <span>03</span>
            <h2>Elastic</h2>
            <p>Elasticsearch stores and searches the app's flexible JSON records.</p>
          </article>
        </div>
      </section>
    </main>
  );
}

export default App;
