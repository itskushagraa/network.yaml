import * as d3 from "d3";
import QRCode from "qrcode";
import * as THREE from "three";
import { useEffect, useRef, useState } from "react";
import {
  Link,
  Navigate,
  Route,
  BrowserRouter as Router,
  Routes,
  useNavigate,
  useLocation,
  useParams,
  useSearchParams,
} from "react-router-dom";
import "./styles.css";

const apiBaseUrl = "/backend";

const profileAttributes = [
  { key: "role", label: "Role / job title" },
  { key: "company", label: "Company / team" },
  { key: "education", label: "Education" },
  { key: "editor", label: "Code editor" },
  { key: "os", label: "Operating system" },
  { key: "first_programming_language", label: "First programming language" },
  { key: "country_of_origin", label: "Country of origin" },
];

function App() {
  return (
    <Router>
      <Shell>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/network" element={<NetworkPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/profile/:userId" element={<ProfilePage />} />
          <Route path="/checkin/:eventId" element={<CheckinPage />} />
          <Route path="/events/new" element={<NewEventPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Shell>
    </Router>
  );
}

function Shell({ children }) {
  const location = useLocation();
  const hasSession = Boolean(getStoredUserId());
  const showNav = ["/network", "/search", "/compare"].includes(location.pathname)
    || location.pathname.startsWith("/profile/");

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <Link className="brand" to="/">
          <span>LB</span>
          <strong>Local Branch</strong>
        </Link>
        {showNav && (
          <nav>
            <Link to="/search">Search</Link>
            <Link to="/compare">Compare</Link>
            <Link to={hasSession ? "/network" : "/"}>Your Network</Link>
          </nav>
        )}
      </header>
      {children}
    </div>
  );
}

function LandingPage() {
  if (getStoredUserId()) {
    return <Navigate to="/network" replace />;
  }

  return (
    <main className="entry-page page-enter">
      <section className="entry-card">
        <p className="eyebrow">Local Branch</p>
        <h1>Scan the event QR to enter.</h1>
        <p className="lede">
          Local Branch starts from an event check-in. Scan the QR code shown by the organizer to join and open your network.
        </p>
      </section>
    </main>
  );
}

function NetworkPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [relatedUsers, setRelatedUsers] = useState([]);
  const [status, setStatus] = useState("Loading your network...");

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
          setStatus(related.length ? `${related.length} shared-attribute connections` : "No shared-attribute connections yet");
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
        <p className="eyebrow">Your Network</p>
        <h1>Your Network</h1>
        <p>{status}</p>
      </section>
      <section className="graph-stage network-graph-stage">
        {user ? (
          <ForceGraph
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

function SearchPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [status, setStatus] = useState("Search by role, company, education, code editor, operating system, first language, or country of origin.");

  async function runSearch(event) {
    event.preventDefault();
    if (!query.trim()) {
      setStatus("Enter an attribute to search.");
      setUsers([]);
      return;
    }

    setStatus("Searching Elastic...");

    try {
      const results = await api.searchUsers(query, 20);
      setUsers(results);
      setStatus(results.length ? `${results.length} people found` : "No matching people found");
    } catch (error) {
      setStatus(error.message);
    }
  }

  return (
    <main className="search-page page-enter">
      <section className="search-command">
        <div>
          <p className="eyebrow">Search</p>
          <h1>Search by any attribute.</h1>
        </div>
        <form onSubmit={runSearch}>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try: people who use Neovim, learned Python, studied at UBC..."
          />
          <button type="submit">Search</button>
        </form>
        <div className="command-meta">
          <span>{status}</span>
        </div>
      </section>

      <section className="results-grid">
        {users.map((user) => (
          <UserCard key={user.id} user={user} onClick={() => navigate(`/profile/${user.id}`)} />
        ))}
      </section>
    </main>
  );
}

function SignupPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  return (
    <main className="form-page page-enter">
      <SignupModal
        initialEmail={params.get("email") ?? ""}
        onClose={() => {
          const eventId = params.get("event_id");
          navigate(eventId ? `/checkin/${eventId}` : "/");
        }}
        onCreated={(user) => {
          const eventId = params.get("event_id");
          if (eventId) {
            navigate(`/checkin/${eventId}?email=${encodeURIComponent(user.email ?? "")}`);
            return;
          }

          storeCurrentUser(user);
          navigate("/network");
        }}
      />
    </main>
  );
}

function SignupModal({ initialEmail = "", onClose, onCreated }) {
  const [status, setStatus] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: initialEmail,
    role: "",
    company: "",
    education: "",
    editor: "",
    os: "",
    first_programming_language: "",
    country_of_origin: "",
  });

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setStatus("Creating profile...");

    try {
      const user = await api.createUser(form);
      onCreated(user);
    } catch (error) {
      if (error.status === 409) {
        setStatus("That email already has a Local Branch profile. Use the event check-in flow with that email instead of signing up again.");
        return;
      }
      setStatus(error.message);
    }
  }

  return (
    <section className="form-card signup-card">
      <button className="form-back" type="button" onClick={onClose}>Back</button>
      <p className="eyebrow">Join Local Branch</p>
      <h1>Create your attribute node.</h1>
      <form onSubmit={submit}>
        <Field label="What should people call you?" name="name" onChange={updateField} placeholder="Ada Lovelace" required value={form.name} />
        <Field label="What email should we use for check-in?" name="email" onChange={updateField} placeholder="ada@example.com" required type="email" value={form.email} />
        <Field label="What role or job title describes you?" name="role" onChange={updateField} placeholder="Frontend engineer, student, founder..." required value={form.role} />
        <Field label="Where do you work or build?" name="company" onChange={updateField} placeholder="Company, school, startup, or independent" required value={form.company} />
        <Field label="Where did you study or learn?" name="education" onChange={updateField} placeholder="UBC, SFU, bootcamp, self-taught..." required value={form.education} />
        <Field label="What code editor do you use?" name="editor" onChange={updateField} placeholder="VS Code, Neovim, IntelliJ..." required value={form.editor} />
        <Field label="What operating system do you use?" name="os" onChange={updateField} placeholder="macOS, Linux, Windows..." required value={form.os} />
        <Field label="What was the first programming language you learned?" name="first_programming_language" onChange={updateField} placeholder="Python, JavaScript, Java..." required value={form.first_programming_language} />
        <Field label="What country are you originally from?" name="country_of_origin" onChange={updateField} placeholder="Canada, India, Brazil..." required value={form.country_of_origin} />
        <button className="primary-cta" type="submit">
          Create profile
        </button>
        {status && <p className="form-status">{status}</p>}
      </form>
    </section>
  );
}

function ProfilePage() {
  const { userId } = useParams();
  const [user, setUser] = useState(null);
  const [eventsById, setEventsById] = useState({});
  const [status, setStatus] = useState("Loading profile...");

  useEffect(() => {
    let ignore = false;

    async function loadProfile() {
      try {
        const [data, events] = await Promise.all([
          api.getUser(userId),
          api.listEvents().catch(() => []),
        ]);
        if (!ignore) {
          setUser(data);
          setEventsById(Object.fromEntries(events.map((event) => [event.id, event])));
          setStatus("");
        }
      } catch (error) {
        if (!ignore) {
          setStatus(error.message);
        }
      }
    }

    loadProfile();
    return () => {
      ignore = true;
    };
  }, [userId]);

  const attendedEvents = (user?.events_attended ?? []).map((eventId) => ({
    id: eventId,
    name: eventsById[eventId]?.name ?? eventId,
    location: eventsById[eventId]?.location,
    date: eventsById[eventId]?.date,
  }));

  return (
    <main className="profile-page page-enter">
      <section className="profile-hero">
        {user ? (
          <>
            <Avatar user={user} large />
            <div>
              <p className="eyebrow">Profile</p>
              <h1>{user.name ?? user.title ?? "Local Branch member"}</h1>
              <p>{[user.role, user.company, user.education].filter(Boolean).join(" • ")}</p>
            </div>
          </>
        ) : (
          <h1>{status}</h1>
        )}
      </section>
      {user && (
        <section className="profile-grid">
          <article className="profile-attributes-card">
            <h2>Profile attributes</h2>
            <AttributeGrid user={user} />
          </article>
          <article>
            <h2>Events attended</h2>
            {attendedEvents.length ? (
              <div className="event-list">
                {attendedEvents.map((event) => (
                  <div key={event.id} className="event-pill">
                    <strong>{event.name}</strong>
                    <span>{[event.location, formatDate(event.date)].filter(Boolean).join(" • ")}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p>No check-ins yet.</p>
            )}
          </article>
        </section>
      )}
    </main>
  );
}

function CheckinPage() {
  const { eventId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const initialEmail = params.get("email") ?? "";
  const [email, setEmail] = useState(initialEmail);
  const [verification, setVerification] = useState(null);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!initialEmail) {
      return;
    }

    let ignore = false;

    async function loadVerification() {
      setStatus("Checking directory...");
      try {
        const result = await api.verifyEmail(initialEmail, eventId);
        if (!ignore) {
          if (!result.exists) {
            navigate(`/signup?event_id=${eventId}&email=${encodeURIComponent(initialEmail)}`);
            return;
          }

          setVerification(result);
          setStatus("Profile found. Confirm check-in.");
        }
      } catch (error) {
        if (!ignore) {
          setStatus(error.message);
        }
      }
    }

    loadVerification();
    return () => {
      ignore = true;
    };
  }, [eventId, initialEmail, navigate]);

  async function verify(event) {
    event.preventDefault();
    setStatus("Checking directory...");

    try {
      const result = await api.verifyEmail(email, eventId);
      if (!result.exists) {
        navigate(`/signup?event_id=${eventId}&email=${encodeURIComponent(email)}`);
        return;
      }

      setVerification(result);
      setStatus("Profile found. Confirm check-in.");
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function confirm() {
    setStatus("Confirming check-in...");

    try {
      const user = await api.confirmCheckin(email, eventId);
      storeCurrentUser(user);
      navigate("/network");
    } catch (error) {
      setStatus(error.message);
    }
  }

  return (
    <main className="form-page page-enter">
      <section className="form-card compact">
        <p className="eyebrow">Event check-in</p>
        <h1>Join this branch.</h1>
        <p className="lede small">Event ID: <code>{eventId}</code></p>
        <form onSubmit={verify}>
          <Field label="What email are you checking in with?" name="email" onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required type="email" value={email} />
          <button className="primary-cta" type="submit">
            Continue
          </button>
        </form>
        {status && <p className="form-status">{status}</p>}
        {verification?.exists && (
          <button className="secondary-cta wide" type="button" onClick={confirm}>
            Confirm check-in
          </button>
        )}
      </section>
    </main>
  );
}

function ThreeForceGraph3D({ users }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const width = el.clientWidth || window.innerWidth;
    const height = el.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 2000);
    camera.position.set(0, 0, 300);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setClearColor(0x000000, 0);
    el.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.65));
    const key = new THREE.DirectionalLight(0x84ffb8, 1.1);
    key.position.set(1, 2, 2);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x4480ff, 0.35);
    fill.position.set(-1, -1, -1);
    scene.add(fill);

    const nodeData = users.map((u) => ({
      user: u,
      x: (Math.random() - 0.5) * 180,
      y: (Math.random() - 0.5) * 180,
      z: (Math.random() - 0.5) * 180,
      vx: 0, vy: 0, vz: 0,
    }));

    const edgeData = [];
    for (let i = 0; i < users.length; i++) {
      for (let j = i + 1; j < users.length; j++) {
        const shared = sharedProfileAttributes(users[i], users[j]);
        if (shared.length > 0) {
          edgeData.push({ i, j, weight: shared.length });
        }
      }
    }

    const sphereGeo = new THREE.SphereGeometry(4.5, 20, 20);
    const nodeMeshes = nodeData.map((nd) => {
      const mat = new THREE.MeshPhongMaterial({
        color: 0x2e6b45,
        emissive: 0x0d2e1a,
        emissiveIntensity: 0.4,
        shininess: 100,
      });
      const mesh = new THREE.Mesh(sphereGeo, mat);
      mesh.position.set(nd.x, nd.y, nd.z);
      scene.add(mesh);
      return mesh;
    });

    const edgeObjects = edgeData.map((edge) => {
      const opacity = Math.min(0.12 + edge.weight * 0.18, 0.85);
      const mat = new THREE.LineBasicMaterial({ color: 0x4fe0c2, transparent: true, opacity });
      const positions = new Float32Array(6);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const line = new THREE.Line(geo, mat);
      scene.add(line);
      return { line, positions: geo.attributes.position };
    });

    let isDragging = false;
    let prevMouse = { x: 0, y: 0 };
    let theta = 0.4;
    let phi = 1.2;
    let orbitRadius = 300;

    const onPointerDown = (e) => { isDragging = true; prevMouse = { x: e.clientX, y: e.clientY }; };
    const onPointerMove = (e) => {
      if (!isDragging) return;
      theta -= (e.clientX - prevMouse.x) * 0.007;
      phi = Math.max(0.08, Math.min(Math.PI - 0.08, phi - (e.clientY - prevMouse.y) * 0.007));
      prevMouse = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = () => { isDragging = false; };
    const onWheel = (e) => { orbitRadius = Math.max(80, Math.min(700, orbitRadius + e.deltaY * 0.35)); };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: true });

    const REPULSION = 2800;
    const ATTRACTION = 0.03;
    const CENTERING = 0.006;
    const DAMPING = 0.87;
    const MAX_TICKS = 320;
    let tick = 0;

    function simulateTick() {
      if (tick >= MAX_TICKS || nodeData.length < 2) return;
      tick++;
      const alpha = 1 - tick / MAX_TICKS;
      for (let i = 0; i < nodeData.length; i++) {
        for (let j = i + 1; j < nodeData.length; j++) {
          const dx = nodeData[j].x - nodeData[i].x;
          const dy = nodeData[j].y - nodeData[i].y;
          const dz = nodeData[j].z - nodeData[i].z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.01;
          const force = (REPULSION * alpha) / (dist * dist);
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          const fz = (dz / dist) * force;
          nodeData[i].vx -= fx; nodeData[i].vy -= fy; nodeData[i].vz -= fz;
          nodeData[j].vx += fx; nodeData[j].vy += fy; nodeData[j].vz += fz;
        }
      }
      for (const edge of edgeData) {
        const a = nodeData[edge.i];
        const b = nodeData[edge.j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const str = ATTRACTION * edge.weight * alpha;
        a.vx += dx * str; a.vy += dy * str; a.vz += dz * str;
        b.vx -= dx * str; b.vy -= dy * str; b.vz -= dz * str;
      }
      for (const nd of nodeData) {
        nd.vx = (nd.vx - nd.x * CENTERING) * DAMPING;
        nd.vy = (nd.vy - nd.y * CENTERING) * DAMPING;
        nd.vz = (nd.vz - nd.z * CENTERING) * DAMPING;
        nd.x += nd.vx; nd.y += nd.vy; nd.z += nd.vz;
      }
    }

    let animId;
    function animate() {
      animId = requestAnimationFrame(animate);
      simulateTick();
      for (let i = 0; i < nodeData.length; i++) {
        nodeMeshes[i].position.set(nodeData[i].x, nodeData[i].y, nodeData[i].z);
      }
      for (let e = 0; e < edgeData.length; e++) {
        const edge = edgeData[e];
        const pos = edgeObjects[e].positions;
        pos.setXYZ(0, nodeData[edge.i].x, nodeData[edge.i].y, nodeData[edge.i].z);
        pos.setXYZ(1, nodeData[edge.j].x, nodeData[edge.j].y, nodeData[edge.j].z);
        pos.needsUpdate = true;
      }
      camera.position.set(
        orbitRadius * Math.sin(phi) * Math.sin(theta),
        orbitRadius * Math.cos(phi),
        orbitRadius * Math.sin(phi) * Math.cos(theta),
      );
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    }
    animate();

    const onResize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(animId);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
      sphereGeo.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, [users]);

  return (
    <div className="three-graph-wrapper">
      <div ref={mountRef} className="three-graph-container" />
      {users.length === 0 && <p className="three-graph-loading">Loading community graph…</p>}
    </div>
  );
}

function NewEventPage() {
  const [status, setStatus] = useState("");
  const [event, setEvent] = useState(null);
  const [qrCode, setQrCode] = useState("");
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({
    name: "",
    description: "",
    location: "Vancouver, BC",
    date: "",
    organizer_email: "",
  });

  useEffect(() => {
    if (!qrCode) return;
    api.searchUsers("", 200).then(setUsers).catch(() => {});
  }, [qrCode]);

  function updateField(nextEvent) {
    const { name, value } = nextEvent.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submit(nextEvent) {
    nextEvent.preventDefault();
    setStatus("Creating event...");

    try {
      const created = await api.createEvent(form);
      const checkinPath = created.checkin_url ?? `/checkin/${created.id}`;
      const absoluteUrl = new URL(checkinPath, window.location.origin).toString();
      const qr = await QRCode.toDataURL(absoluteUrl, {
        color: { dark: "#17211b", light: "#fffaf0" },
        margin: 1,
        width: 480,
      });
      setEvent({ ...created, checkin_url: checkinPath, absoluteUrl });
      setQrCode(qr);
    } catch (error) {
      setStatus(error.message);
    }
  }

  if (event && qrCode) {
    return (
      <>
        <ThreeForceGraph3D users={users} />
        <aside className="qr-overlay">
          <p className="eyebrow">Check-in link</p>
          <h2 className="qr-overlay-title">{event.name}</h2>
          <img alt={`QR code for ${event.name}`} src={qrCode} />
          <code>{event.absoluteUrl}</code>
          <Link className="secondary-cta wide" to={event.checkin_url}>
            Open check-in page
          </Link>
        </aside>
      </>
    );
  }

  return (
    <main className="event-page page-enter">
      <section className="form-card">
        <p className="eyebrow">Create event</p>
        <h1>Make the next branch point.</h1>
        <form onSubmit={submit}>
          <Field label="What is this event called?" name="name" onChange={updateField} placeholder="Cloud Summit Afterparty" required value={form.name} />
          <Field label="Where is it happening?" name="location" onChange={updateField} required value={form.location} />
          <Field label="When does it start?" name="date" onChange={updateField} type="datetime-local" value={form.date} />
          <Field label="What organizer email owns this event?" name="organizer_email" onChange={updateField} placeholder="organizer@example.com" required type="email" value={form.organizer_email} />
          <label className="field field-full">
            <span>What should attendees know before they scan?</span>
            <textarea name="description" onChange={updateField} value={form.description} />
          </label>
          <button className="primary-cta" type="submit">
            Generate check-in QR
          </button>
          {status && <p className="form-status">{status}</p>}
        </form>
      </section>
    </main>
  );
}

function ComparePage() {
  const [form, setForm] = useState({ email_a: "", email_b: "" });
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  function updateField(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    setStatus("Asking the AI…");
    try {
      const [comparison, userA, userB] = await Promise.all([
        api.compareUsers(form.email_a.trim(), form.email_b.trim()),
        api.getUserByEmail(form.email_a.trim()),
        api.getUserByEmail(form.email_b.trim()),
      ]);
      setResult({ ...comparison, userA, userB });
      setStatus("");
    } catch (err) {
      setStatus(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="compare-page page-enter">
      <section className="compare-command">
        <p className="eyebrow">AI Compare</p>
        <h1>Who out-devs who?</h1>
        <form className="compare-form" onSubmit={submit}>
          <Field label="First dev" name="email_a" onChange={updateField} placeholder="alice@example.com" required type="email" value={form.email_a} />
          <Field label="Second dev" name="email_b" onChange={updateField} placeholder="bob@example.com" required type="email" value={form.email_b} />
          <button className="primary-cta compare-submit" disabled={loading} type="submit">
            {loading ? "…" : "Compare"}
          </button>
        </form>
        {status && <div className="command-meta"><span>{status}</span></div>}
      </section>

      {result && (
        <section className="compare-result">
          <div className="compare-arena">
            <CompareCard sharedWith={result.userB} user={result.userA} />
            <div className="compare-vs-col">
              <span className="compare-vs">VS</span>
            </div>
            <CompareCard sharedWith={result.userA} user={result.userB} />
          </div>
          <div className="compare-verdict">
            <p className="eyebrow">AI Verdict</p>
            <p className="compare-verdict-text">"{result.summary}"</p>
          </div>
        </section>
      )}
    </main>
  );
}

function CompareCard({ user, sharedWith }) {
  const navigate = useNavigate();
  if (!user) return <div className="compare-card compare-card-empty" />;
  const shared = sharedWith ? sharedProfileAttributes(user, sharedWith) : [];
  return (
    <article
      className="compare-card"
      role="button"
      tabIndex={0}
      onClick={() => navigate(`/profile/${user.id}`)}
      onKeyDown={(e) => { if (e.key === "Enter") navigate(`/profile/${user.id}`); }}
    >
      <div className="compare-card-header">
        <Avatar user={user} large />
        <div>
          <strong>{user.name}</strong>
          <span>{[user.role, user.company].filter(Boolean).join(" · ")}</span>
        </div>
      </div>
      <div className="attribute-grid">
        {profileAttributes.map((attr) => (
          <div key={attr.key} className={`attribute-pill${shared.includes(attr.key) ? " shared" : ""}`}>
            <span>{attr.label}</span>
            <strong>{user[attr.key] || "Unknown"}</strong>
          </div>
        ))}
      </div>
    </article>
  );
}

function ForceGraph({ centerUser, users, onSelect }) {
  const svgRef = useRef(null);

  useEffect(() => {
    if (!svgRef.current) {
      return;
    }

    const width = svgRef.current.clientWidth || 900;
    const height = svgRef.current.clientHeight || 620;
    const maxScore = Math.max(...users.map((user) => user.score ?? user._score ?? 1), 1);
    const nodes = [
      { ...centerUser, isCenter: true, score: maxScore },
      ...users.map((user) => ({ ...user, isCenter: false, score: user.score ?? user._score ?? 1 })),
    ];
    const links = users.map((user) => ({
      source: centerUser.id,
      target: user.id,
      score: user.score ?? user._score ?? 1,
      strength: 0.25,
    }));

    for (let i = 0; i < users.length; i += 1) {
      for (let j = i + 1; j < users.length; j += 1) {
        const shared = sharedProfileAttributes(users[i], users[j]);
        if (shared.length > 0) {
          links.push({
            source: users[i].id,
            target: users[j].id,
            score: shared.length,
            strength: Math.min(shared.length * 0.08, 0.35),
          });
        }
      }
    }

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();
    svg.attr("viewBox", `0 0 ${width} ${height}`);

    const defs = svg.append("defs");
    const glow = defs.append("filter").attr("id", "node-glow");
    glow.append("feGaussianBlur").attr("stdDeviation", "4").attr("result", "coloredBlur");
    const merge = glow.append("feMerge");
    merge.append("feMergeNode").attr("in", "coloredBlur");
    merge.append("feMergeNode").attr("in", "SourceGraphic");

    const linkGroup = svg.append("g").attr("class", "graph-links");
    const nodeGroup = svg.append("g").attr("class", "graph-nodes");

    const simulation = d3.forceSimulation(nodes)
      .force("link", d3.forceLink(links).id((node) => node.id)
        .distance((link) => 76 + (1 - (link.score ?? 1) / maxScore) * 210)
        .strength((link) => link.strength ?? 0.2))
      .force("charge", d3.forceManyBody().strength((node) => (node.isCenter ? -760 : -220)))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collision", d3.forceCollide().radius((node) => (node.isCenter ? 78 : 48)));

    const link = linkGroup.selectAll("line")
      .data(links)
      .join("line")
      .attr("stroke-width", (data) => 1.2 + (data.score ?? 1) / maxScore * 3);

    const node = nodeGroup.selectAll("g")
      .data(nodes)
      .join("g")
      .attr("class", (data) => `graph-node ${data.isCenter ? "center-node" : ""}`)
      .call(d3.drag()
        .on("start", (event, data) => {
          if (!event.active) simulation.alphaTarget(0.3).restart();
          data.fx = data.x;
          data.fy = data.y;
        })
        .on("drag", (event, data) => {
          data.fx = event.x;
          data.fy = event.y;
        })
        .on("end", (event, data) => {
          if (!event.active) simulation.alphaTarget(0);
          if (!data.isCenter) {
            data.fx = null;
            data.fy = null;
          }
        }));

    node.append("circle")
      .attr("r", (data) => (data.isCenter ? 54 : 30 + Math.min(data.score / maxScore, 1) * 12))
      .attr("filter", "url(#node-glow)");

    node.append("text")
      .attr("dy", 5)
      .attr("text-anchor", "middle")
      .text((data) => initials(data.name ?? data.title ?? "LB"));

    node.append("title")
      .text((data) => `${data.name ?? data.title}\n${data.role ?? ""}\n${profileSummary(data)}`);

    node.on("click", (_, data) => {
      onSelect(data);
    });

    simulation.on("tick", () => {
      link
        .attr("x1", (data) => data.source.x)
        .attr("y1", (data) => data.source.y)
        .attr("x2", (data) => data.target.x)
        .attr("y2", (data) => data.target.y);

      node.attr("transform", (data) => `translate(${data.x},${data.y})`);
    });

    return () => simulation.stop();
  }, [centerUser, onSelect, users]);

  return <svg ref={svgRef} className="force-graph" role="img" aria-label="Force directed people graph" />;
}

function UserCard({ user, onClick }) {
  return (
    <button className="user-card" type="button" onClick={onClick}>
      <div className="user-card-header">
        <Avatar user={user} />
        <div>
          <strong>{user.name}</strong>
          <span>{user.role}</span>
        </div>
      </div>
      <AttributeGrid user={user} compact />
    </button>
  );
}

function AttributeGrid({ user, compact = false }) {
  return (
    <div className={`attribute-grid ${compact ? "compact" : ""}`}>
      {profileAttributes.map((attribute) => (
        <div key={attribute.key} className="attribute-pill">
          <span>{attribute.label}</span>
          <strong>{user[attribute.key] || "Unknown"}</strong>
        </div>
      ))}
    </div>
  );
}

function Field({ label, name, onChange, type = "text", value, ...rest }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input name={name} onChange={onChange} type={type} value={value} {...rest} />
    </label>
  );
}

function Avatar({ user, large = false }) {
  return <div className={`avatar ${large ? "large" : ""}`}>{initials(user.name ?? user.title ?? "LB")}</div>;
}

const api = {
  async health() {
    return request("/health");
  },
  async searchUsers(query, limit = 20) {
    try {
      const data = await request(`/api/users/search?q=${encodeURIComponent(query)}&limit=${limit}`);
      return normalizeUsers(data.users ?? data.results ?? []);
    } catch (error) {
      if (error.status !== 404) {
        throw error;
      }
      const fallback = await request(`/api/search?q=${encodeURIComponent(query)}&limit=${limit}`);
      return normalizeUsers(fallback.users ?? fallback.records ?? []);
    }
  },
  async getUserByEmail(email) {
    try {
      const data = await request(`/api/users/by-email?email=${encodeURIComponent(email)}`);
      if (!data || data.error) {
        return null;
      }
      return data;
    } catch (error) {
      if (error.status === 404) {
        return null;
      }
      throw error;
    }
  },
  async createUser(payload) {
    try {
      return await request("/api/users", jsonOptions(payload));
    } catch (error) {
      if (error.status !== 404) {
        throw error;
      }
      return request("/api/records", jsonOptions({ type: "user", ...payload }));
    }
  },
  async getUser(userId) {
    try {
      return await request(`/api/users/${encodeURIComponent(userId)}`);
    } catch (error) {
      if (error.status !== 404) {
        throw error;
      }
      return request(`/api/records/${encodeURIComponent(userId)}`);
    }
  },
  async relatedUsers(userId, limit = 30) {
    const data = await request(`/api/users/${encodeURIComponent(userId)}/related?limit=${limit}`);
    return normalizeUsers(data.users ?? []);
  },
  async createEvent(payload) {
    try {
      return await request("/api/events", jsonOptions(payload));
    } catch (error) {
      if (error.status !== 404) {
        throw error;
      }
      const record = await request("/api/records", jsonOptions({ type: "event", ...payload }));
      return {
        ...record,
        name: record.name ?? record.title ?? payload.name,
        checkin_url: `/checkin/${record.id}`,
      };
    }
  },
  async listEvents(limit = 100) {
    const data = await request(`/api/events?limit=${limit}`);
    return data.events ?? [];
  },
  async verifyEmail(email, eventId) {
    return request("/api/checkin/verify-email", jsonOptions({ email, event_id: eventId }));
  },
  async confirmCheckin(email, eventId) {
    const data = await request("/api/checkin/confirm", jsonOptions({ email, event_id: eventId }));
    return data.user ?? data;
  },
  async compareUsers(emailA, emailB) {
    return request("/api/users/compare", jsonOptions({ user_a_email: emailA, user_b_email: emailB }));
  },
};

function storeCurrentUser(user) {
  if (!user?.id) {
    return;
  }

  window.localStorage.setItem("localBranchUserId", user.id);
  if (user.email) {
    window.localStorage.setItem("localBranchUserEmail", user.email);
  }
}

function getStoredUserId() {
  return window.localStorage.getItem("localBranchUserId");
}

async function request(path, options = {}) {
  const response = await fetch(`${apiBaseUrl}${path}`, options);
  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const detail = typeof data?.detail === "string"
      ? data.detail
      : typeof data === "string"
        ? data
        : `${path} failed with ${response.status}`;
    const error = new Error(detail);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  return data;
}

function jsonOptions(payload) {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  };
}

function normalizeUsers(users) {
  return users.map((user) => ({
    ...user,
    score: user.score ?? user._score ?? 1,
    name: user.name ?? user.title ?? user.email ?? "Unnamed member",
    role: user.role ?? user.type ?? "Community member",
    company: user.company ?? "",
    education: user.education ?? "",
    editor: user.editor ?? "",
    os: user.os ?? "",
    first_programming_language: user.first_programming_language ?? "",
    country_of_origin: user.country_of_origin ?? "",
  }));
}

function sharedProfileAttributes(first, second) {
  return profileAttributes
    .filter((attribute) => normalizeMatch(first[attribute.key]) && normalizeMatch(first[attribute.key]) === normalizeMatch(second[attribute.key]))
    .map((attribute) => attribute.key);
}

function normalizeMatch(value) {
  return String(value ?? "").trim().toLowerCase();
}

function profileSummary(user) {
  return profileAttributes
    .slice(1, 4)
    .map((attribute) => user[attribute.key])
    .filter(Boolean)
    .join(" • ");
}

function formatDate(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function initials(value) {
  return String(value)
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default App;
