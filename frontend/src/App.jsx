import * as d3 from "d3";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import {
  Link,
  Navigate,
  Route,
  BrowserRouter as Router,
  Routes,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import "./styles.css";

const apiBaseUrl = "/backend";
const currentUser = {
  id: "current-user",
  name: "You",
  role: "Local Branch Explorer",
  company: "Vancouver Tech",
  location: "Vancouver, BC",
  skills: ["Community", "Search", "Cloud"],
  bio: "Your node anchors the graph. Search finds people around you.",
};

const demoUsers = [
  {
    id: "demo-1",
    name: "Maya Chen",
    role: "Platform Engineer",
    company: "Northstar Cloud",
    location: "Vancouver, BC",
    skills: ["Kubernetes", "Python", "Elastic"],
    bio: "Builds observable cloud infrastructure and incident response tooling.",
    score: 9.8,
  },
  {
    id: "demo-2",
    name: "Ravi Patel",
    role: "AI Product Engineer",
    company: "SignalForge",
    location: "Vancouver, BC",
    skills: ["React", "LLMs", "Search"],
    bio: "Turns messy product ideas into fast AI-assisted workflows.",
    score: 7.4,
  },
  {
    id: "demo-3",
    name: "Elena Brooks",
    role: "Security Lead",
    company: "HarborSec",
    location: "Vancouver, BC",
    skills: ["Security", "GCP", "Threat Detection"],
    bio: "Works on abuse prevention and secure cloud systems.",
    score: 6.6,
  },
];

function App() {
  return (
    <Router>
      <Shell>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/profile/:userId" element={<ProfilePage />} />
          <Route path="/checkin/:eventId" element={<CheckinPage />} />
          <Route path="/events/new" element={<NewEventPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Shell>
    </Router>
  );
}

function Shell({ children }) {
  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <Link className="brand" to="/">
          <span>LB</span>
          <strong>Local Branch</strong>
        </Link>
        <nav>
          <Link to="/search">Search</Link>
          <Link to="/signup">Join</Link>
          <Link to="/events/new">Create event</Link>
        </nav>
      </header>
      {children}
    </div>
  );
}

function LandingPage() {
  return (
    <main className="landing-page page-enter">
      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow">Elastic-powered people discovery</p>
          <h1>Find anyone in your local tech community.</h1>
          <p className="lede">
            Local Branch turns meetup and hackathon attendance into a living,
            searchable graph of builders, operators, founders, designers, and
            students around Vancouver.
          </p>
          <div className="hero-actions">
            <Link className="primary-cta" to="/search">
              Open the graph
            </Link>
            <Link className="secondary-cta" to="/signup">
              Join the directory
            </Link>
          </div>
        </div>
        <GraphPreview />
      </section>
      <section className="signal-strip">
        <article>
          <span>01</span>
          <strong>Profiles become searchable</strong>
          <p>Every signup is indexed into Elastic as a discoverable person.</p>
        </article>
        <article>
          <span>02</span>
          <strong>Scores shape the graph</strong>
          <p>Elastic relevance pulls the closest matches toward your node.</p>
        </article>
        <article>
          <span>03</span>
          <strong>Events grow the directory</strong>
          <p>QR check-ins add attendees to the local tech memory.</p>
        </article>
      </section>
    </main>
  );
}

function SearchPage() {
  const [query, setQuery] = useState("Kubernetes DevOps Vancouver");
  const [users, setUsers] = useState(demoUsers);
  const [selectedUser, setSelectedUser] = useState(null);
  const [status, setStatus] = useState("Ready");
  const [health, setHealth] = useState(null);

  useEffect(() => {
    let ignore = false;

    async function loadInitial() {
      try {
        const [healthData, usersData] = await Promise.all([
          api.health(),
          api.searchUsers("Vancouver", 20),
        ]);
        if (!ignore) {
          setHealth(healthData);
          setUsers(usersData.length ? usersData : demoUsers);
          setStatus("Elastic-backed graph ready");
        }
      } catch {
        if (!ignore) {
          setUsers(demoUsers);
          setStatus("Demo graph loaded while backend catches up");
        }
      }
    }

    loadInitial();
    return () => {
      ignore = true;
    };
  }, []);

  async function runSearch(event) {
    event.preventDefault();
    setStatus("Searching Elastic...");

    try {
      const results = await api.searchUsers(query, 20);
      setUsers(results.length ? results : demoUsers);
      setSelectedUser(null);
      setStatus(`${results.length || demoUsers.length} people mapped`);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function seedUsers() {
    setStatus("Seeding demo data...");
    try {
      const result = await api.seed();
      setStatus(`Seeded ${result.indexed ?? "demo"} records`);
      const results = await api.searchUsers(query, 20);
      setUsers(results.length ? results : demoUsers);
    } catch (error) {
      setStatus(error.message);
    }
  }

  return (
    <main className="search-page page-enter">
      <section className="search-command">
        <div>
          <p className="eyebrow">Graph search</p>
          <h1>Search people by intent, not filters.</h1>
        </div>
        <form onSubmit={runSearch}>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try: DevOps engineers in Vancouver who know Kubernetes"
          />
          <button type="submit">Map matches</button>
        </form>
        <div className="command-meta">
          <span>{status}</span>
          <span>
            Backend: <code>{health?.storage?.backend ?? "checking"}</code>
          </span>
          <button type="button" onClick={seedUsers}>
            Seed demo data
          </button>
        </div>
      </section>

      <section className="graph-stage">
        <ForceGraph
          centerUser={currentUser}
          users={users}
          onSelect={setSelectedUser}
        />
        <ProfilePanel
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
        />
      </section>
    </main>
  );
}

function SignupPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [status, setStatus] = useState("");
  const [form, setForm] = useState({
    user_type: "attendee",
    name: "",
    email: params.get("email") ?? "",
    role: "",
    company: "",
    location: "Vancouver, BC",
    skills: "",
    bio: "",
    linkedin_url: "",
    github_url: "",
  });

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setStatus("Creating profile...");

    try {
      const user = await api.createUser({
        ...form,
        skills: splitSkills(form.skills),
      });
      const eventId = params.get("event_id");

      if (eventId) {
        await api.confirmCheckin(form.email, eventId);
      }

      navigate(`/profile/${user.id ?? encodeURIComponent(form.email)}`);
    } catch (error) {
      if (error.status === 409) {
        setStatus("That email already has a Local Branch profile. Use the event check-in flow with that email instead of signing up again.");
        return;
      }
      setStatus(error.message);
    }
  }

  return (
    <main className="form-page page-enter">
      <section className="form-card">
        <p className="eyebrow">Join Local Branch</p>
        <h1>Create your discoverable node.</h1>
        <form onSubmit={submit}>
          <div className="role-toggle">
            <label>
              <input
                checked={form.user_type === "attendee"}
                name="user_type"
                onChange={updateField}
                type="radio"
                value="attendee"
              />
              Attendee
            </label>
            <label>
              <input
                checked={form.user_type === "organizer"}
                name="user_type"
                onChange={updateField}
                type="radio"
                value="organizer"
              />
              Organizer
            </label>
          </div>
          <Field label="Name" name="name" onChange={updateField} required value={form.name} />
          <Field label="Email" name="email" onChange={updateField} required type="email" value={form.email} />
          <Field label="Role / Job Title" name="role" onChange={updateField} required value={form.role} />
          <Field label="Company" name="company" onChange={updateField} value={form.company} />
          <Field label="Location" name="location" onChange={updateField} required value={form.location} />
          <Field label="Skills" name="skills" onChange={updateField} placeholder="Python, Kubernetes, React" required value={form.skills} />
          <label className="field field-full">
            <span>Bio</span>
            <textarea name="bio" onChange={updateField} value={form.bio} />
          </label>
          <Field label="LinkedIn URL" name="linkedin_url" onChange={updateField} value={form.linkedin_url} />
          <Field label="GitHub URL" name="github_url" onChange={updateField} value={form.github_url} />
          <button className="primary-cta" type="submit">
            Create profile
          </button>
          {status && <p className="form-status">{status}</p>}
        </form>
      </section>
    </main>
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
              <p>{[user.role, user.company, user.location].filter(Boolean).join(" • ")}</p>
            </div>
          </>
        ) : (
          <h1>{status}</h1>
        )}
      </section>
      {user && (
        <section className="profile-grid">
          <article>
            <h2>Bio</h2>
            <p>{user.bio ?? user.description ?? "No bio yet."}</p>
          </article>
          <article>
            <h2>Skills</h2>
            <div className="tag-list">
              {(user.skills ?? user.tags ?? []).map((skill) => (
                <span key={skill}>{skill}</span>
              ))}
            </div>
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
          <article>
            <h2>Links</h2>
            <p>{user.linkedin_url || user.github_url ? "Links available on profile data." : "No links yet."}</p>
          </article>
        </section>
      )}
    </main>
  );
}

function CheckinPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [verification, setVerification] = useState(null);
  const [status, setStatus] = useState("");

  async function verify(event) {
    event.preventDefault();
    setStatus("Checking directory...");

    try {
      const result = await api.verifyEmail(email, eventId);
      setVerification(result);
      setStatus(result.exists ? "Profile found. Confirm check-in." : "No profile found. Create one first.");
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function confirm() {
    setStatus("Confirming check-in...");

    try {
      const user = await api.confirmCheckin(email, eventId);
      navigate(`/profile/${user.id ?? encodeURIComponent(email)}`);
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
          <Field label="Email" name="email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} />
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
        {verification && !verification.exists && (
          <Link className="secondary-cta wide" to={`/signup?event_id=${eventId}&email=${encodeURIComponent(email)}`}>
            Create profile for this event
          </Link>
        )}
      </section>
    </main>
  );
}

function NewEventPage() {
  const [status, setStatus] = useState("");
  const [event, setEvent] = useState(null);
  const [qrCode, setQrCode] = useState("");
  const [form, setForm] = useState({
    name: "",
    description: "",
    location: "Vancouver, BC",
    date: "",
    organizer_email: "",
  });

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
      setStatus("Event ready.");
    } catch (error) {
      setStatus(error.message);
    }
  }

  return (
    <main className="event-page page-enter">
      <section className="form-card">
        <p className="eyebrow">Create event</p>
        <h1>Make the next branch point.</h1>
        <form onSubmit={submit}>
          <Field label="Event name" name="name" onChange={updateField} required value={form.name} />
          <Field label="Location" name="location" onChange={updateField} required value={form.location} />
          <Field label="Date" name="date" onChange={updateField} type="datetime-local" value={form.date} />
          <Field label="Organizer email" name="organizer_email" onChange={updateField} required type="email" value={form.organizer_email} />
          <label className="field field-full">
            <span>Description</span>
            <textarea name="description" onChange={updateField} value={form.description} />
          </label>
          <button className="primary-cta" type="submit">
            Generate check-in QR
          </button>
          {status && <p className="form-status">{status}</p>}
        </form>
      </section>
      {event && (
        <section className="qr-card">
          <p className="eyebrow">Check-in link</p>
          <h2>{event.name}</h2>
          <img alt={`QR code for ${event.name}`} src={qrCode} />
          <code>{event.absoluteUrl}</code>
          <Link className="secondary-cta wide" to={event.checkin_url}>
            Open check-in page
          </Link>
        </section>
      )}
    </main>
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
        const shared = sharedSkills(users[i], users[j]);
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
      .text((data) => `${data.name ?? data.title}\n${data.role ?? ""}\n${(data.skills ?? []).slice(0, 3).join(", ")}`);

    node.on("click", (_, data) => {
      if (!data.isCenter) {
        onSelect(data);
      }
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

function GraphPreview() {
  return (
    <div className="graph-preview" aria-hidden="true">
      <div className="preview-node node-you">You</div>
      <div className="preview-node node-a">MC</div>
      <div className="preview-node node-b">RP</div>
      <div className="preview-node node-c">EB</div>
      <div className="preview-orbit orbit-a" />
      <div className="preview-orbit orbit-b" />
    </div>
  );
}

function ProfilePanel({ user, onClose }) {
  return (
    <aside className={`profile-panel ${user ? "open" : ""}`}>
      {user && (
        <>
          <button type="button" onClick={onClose}>Close</button>
          <Avatar user={user} large />
          <h2>{user.name ?? user.title}</h2>
          <p>{[user.role, user.company, user.location].filter(Boolean).join(" • ")}</p>
          <p>{user.bio ?? user.description}</p>
          <div className="tag-list">
            {(user.skills ?? user.tags ?? []).map((skill) => (
              <span key={skill}>{skill}</span>
            ))}
          </div>
          <Link className="secondary-cta wide" to={`/profile/${user.id}`}>
            Open full profile
          </Link>
        </>
      )}
    </aside>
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
  async seed() {
    return request("/api/seed", { method: "POST" });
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
};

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
    skills: Array.isArray(user.skills)
      ? user.skills
      : splitSkills(user.skills ?? user.tags?.join(",") ?? ""),
    name: user.name ?? user.title ?? user.email ?? "Unnamed member",
    role: user.role ?? user.type ?? "Community member",
  }));
}

function splitSkills(value) {
  if (Array.isArray(value)) {
    return value;
  }

  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function sharedSkills(first, second) {
  const a = new Set((first.skills ?? []).map((skill) => skill.toLowerCase()));
  return (second.skills ?? []).filter((skill) => a.has(skill.toLowerCase()));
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
