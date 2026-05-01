import { useEffect, useState } from "react";
import "./styles.css";

const apiBaseUrl = "/backend";

function App() {
  const [status, setStatus] = useState({ state: "loading", data: null, error: null });
  const [items, setItems] = useState([]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadStatus() {
      try {
        const response = await fetch(`${apiBaseUrl}/api/message`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Backend responded with ${response.status}`);
        }

        const data = await response.json();
        const itemsResponse = await fetch(`${apiBaseUrl}/api/items`, {
          signal: controller.signal,
        });

        if (!itemsResponse.ok) {
          throw new Error(`Items endpoint responded with ${itemsResponse.status}`);
        }

        const itemsData = await itemsResponse.json();
        setStatus({ state: "ready", data, error: null });
        setItems(itemsData.items);
      } catch (error) {
        if (error.name !== "AbortError") {
          setStatus({ state: "error", data: null, error: error.message });
        }
      }
    }

    loadStatus();

    return () => controller.abort();
  }, []);

  return (
    <main className="page-shell">
      <section className="hero-card">
        <p className="eyebrow">React + FastAPI template</p>
        <h1>Hackathon starter architecture</h1>
        <p className="lede">
          A clean baseline where Vercel serves the React frontend and FastAPI
          backend from one project.
        </p>

        <div className="status-panel">
          <div>
            <span className={`status-dot status-${status.state}`} />
            <strong>Backend connection</strong>
          </div>
          {status.state === "loading" && <p>Checking FastAPI...</p>}
          {status.state === "ready" && (
            <p>
              {status.data.title}: {status.data.message}
            </p>
          )}
          {status.state === "error" && (
            <p>
              Could not reach the backend. Check that the FastAPI service is
              mounted at <code>/backend</code>. Error: {status.error}
            </p>
          )}
        </div>

        <div className="status-panel">
          <div>
            <span className="status-dot status-ready" />
            <strong>Firestore-ready JSON storage</strong>
          </div>
          <p>
            Sample item count: {items.length}. The backend uses in-memory storage
            locally and switches to Firestore when configured in Vercel.
          </p>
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
            <p>FastAPI app deployed as a Vercel backend service at /backend.</p>
          </article>
          <article>
            <span>03</span>
            <h2>Assets</h2>
            <p>Shared space for design files, images, data samples, and hackathon notes.</p>
          </article>
        </div>
      </section>
    </main>
  );
}

export default App;
