import { useEffect, useState } from "react";
import "./styles.css";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";

function App() {
  const [status, setStatus] = useState({ state: "loading", data: null, error: null });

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
        setStatus({ state: "ready", data, error: null });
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
          A clean baseline where Vercel serves the frontend and Cloud Run serves
          the Dockerized API.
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
              Could not reach the backend. Check <code>VITE_API_BASE_URL</code>{" "}
              and CORS settings. Error: {status.error}
            </p>
          )}
        </div>

        <div className="architecture-grid" aria-label="Architecture overview">
          <article>
            <span>01</span>
            <h2>Frontend</h2>
            <p>React app built by Vite and deployed from the frontend folder to Vercel.</p>
          </article>
          <article>
            <span>02</span>
            <h2>Backend</h2>
            <p>FastAPI app packaged with Docker and deployed as a Cloud Run service.</p>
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

