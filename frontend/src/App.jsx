import QRCode from "qrcode";
import * as d3 from "d3";
import * as THREE from "three";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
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

// ── i18n ──────────────────────────────────────────────────────────────────────

const T = {
  en: {
    // nav
    nav_search: "search",
    nav_network: "network",
    footer_ok: "network.yaml · Cloud Summit 2026 · search by Elasticsearch · healthy",
    footer_bad: "network.yaml · Cloud Summit 2026 · search by Elasticsearch · degraded — but we're on it.",
    // landing
    land_eyebrow: "network.yaml",
    land_h1: "Networking, but indexed.",
    land_lede: "Powered by Elasticsearch. Scan the event QR shown by the organizer to deploy your config into the cluster.",
    // network
    net_eyebrow: "network",
    net_h1: "your network",
    net_loading: "Loading your network...",
    net_connections: (n) => `Elasticsearch found ${n} match${n !== 1 ? "es" : ""}.`,
    net_empty: "No matches yet. Either you're early, or your config is very unique.",
    // search
    srch_eyebrow: "search",
    srch_h1: "search the cluster",
    srch_placeholder: "search by name, company, role, anything...",
    srch_idle: "Type a name, company, role, or city. Elasticsearch will do the rest.",
    srch_enter: "Missing query. Give Elasticsearch something to index against.",
    srch_searching: "Asking Elasticsearch...",
    srch_results: (n, ms) => `${n} match${n !== 1 ? "es" : ""} in ${ms}s.`,
    srch_none: "No matches. Either they're not here, or their config is hiding from us.",
    // signup
    su_back: "Back",
    su_eyebrow: "your_config.yaml",
    su_h1: "Tell us about you. We'll find your people.",
    su_f_name: "name",
    su_f_name_ph: "e.g. Jane Doe",
    su_f_email: "email",
    su_f_email_ph: "ada@example.com",
    su_f_role: "role",
    su_f_role_ph: "e.g. Backend Engineer",
    su_f_company: "company",
    su_f_company_ph: "e.g. Stripe",
    su_f_education: "alma_mater",
    su_f_education_ph: "Where you studied",
    su_f_editor: "preferred_editor",
    su_f_editor_ph: "VS Code, Neovim, IntelliJ...",
    su_f_os: "preferred_os",
    su_f_os_ph: "macOS, Linux, Windows...",
    su_f_language: "first_language",
    su_f_language_ph: "The one that broke your heart first",
    su_f_origin: "region",
    su_f_origin_ph: "e.g. Vancouver, CA",
    su_cta: "Deploy →",
    su_loading: "Indexing you into Elasticsearch...",
    su_conflict: "You're already in the cluster. Welcome back.",
    // profile
    prof_eyebrow: "config.yaml",
    prof_loading: "Loading config...",
    prof_attrs: "config.yaml",
    prof_events: "Events attended",
    prof_no_events: "No check-ins yet.",
    // attribute labels
    attr_role: "Role / job title",
    attr_company: "Company / team",
    attr_education: "Education",
    attr_editor: "Code editor",
    attr_os: "Operating system",
    attr_language: "First programming language",
    attr_region: "Country of origin",
    // check-in
    ci_eyebrow: "Event check-in",
    ci_h1: "Join this branch.",
    ci_f_email: "What email are you checking in with?",
    ci_f_email_ph: "you@example.com",
    ci_cta: "Deploy your config →",
    ci_checking: "Checking directory...",
    ci_found: "Profile found. Confirm check-in.",
    ci_confirm: "Confirm check-in",
    // new event
    ev_eyebrow: "Create event",
    ev_h1: "Make the next branch point.",
    ev_f_name: "What is this event called?",
    ev_f_name_ph: "Cloud Summit Afterparty",
    ev_f_location: "Where is it happening?",
    ev_f_date: "When does it start?",
    ev_f_org: "What organizer email owns this event?",
    ev_f_org_ph: "organizer@example.com",
    ev_f_desc: "What should attendees know before they scan?",
    ev_cta: "Generate check-in QR",
    ev_ready: "Event ready.",
    ev_creating: "Creating event...",
    ev_qr_eyebrow: "Check-in link",
    ev_qr_open: "Open check-in page",
    ev_graph_loading: "Loading community graph…",
    // verdict
    verd_eyebrow: "verdict",
    verd_loading: "Calculating shared values...",
  },
  fr: {
    // nav
    nav_search: "recherche",
    nav_network: "réseau",
    footer_ok: "network.yaml · Cloud Summit 2026 · recherche par Elasticsearch · sain",
    footer_bad: "network.yaml · Cloud Summit 2026 · recherche par Elasticsearch · dégradé — on s'en occupe.",
    // landing
    land_eyebrow: "network.yaml",
    land_h1: "Scannez le QR de l’événement pour entrer.",
    land_lede: "network.yaml commence par un enregistrement à un événement. Scannez le code QR affiché par l’organisateur pour rejoindre et ouvrir votre réseau.",
    // network
    net_eyebrow: "Votre Réseau",
    net_h1: "Votre Réseau",
    net_loading: "Chargement de votre réseau…",
    net_connections: (n) => `${n} connexion${n !== 1 ? "s" : ""} avec attributs partagés`,
    net_empty: "Aucune connexion avec attributs partagés",
    // search
    srch_eyebrow: "Recherche",
    srch_h1: "Recherchez par n’importe quel attribut.",
    srch_placeholder: "Essayez : personnes utilisant Neovim, ayant appris Python, étudié à UBC…",
    srch_idle: "Recherchez par rôle, entreprise, éducation, éditeur, système d’exploitation, premier langage ou pays d’origine.",
    srch_enter: "Entrez un attribut à rechercher.",
    srch_searching: "Recherche dans Elasticsearch…",
    srch_results: (n, ms) => `${n} correspondance${n !== 1 ? "s" : ""} en ${ms}s.`,
    srch_none: "Aucune personne trouvée",
    // signup
    su_back: "Retour",
    su_eyebrow: "Rejoindre network.yaml",
    su_h1: "Créez votre nœud d’attributs.",
    su_f_name: "Comment devrait-on vous appeler ?",
    su_f_name_ph: "Ada Lovelace",
    su_f_email: "Quel courriel utiliser pour l’enregistrement ?",
    su_f_email_ph: "ada@exemple.com",
    su_f_role: "Quel rôle ou titre vous décrit ?",
    su_f_role_ph: "Ingénieure frontend, étudiant, fondatrice…",
    su_f_company: "Où travaillez-vous ou construisez-vous ?",
    su_f_company_ph: "Entreprise, école, startup ou indépendant",
    su_f_education: "Où avez-vous étudié ou appris ?",
    su_f_education_ph: "UBC, SFU, bootcamp, autodidacte…",
    su_f_editor: "Quel éditeur de code utilisez-vous ?",
    su_f_editor_ph: "VS Code, Neovim, IntelliJ…",
    su_f_os: "Quel système d’exploitation utilisez-vous ?",
    su_f_os_ph: "macOS, Linux, Windows…",
    su_f_language: "Quel a été votre premier langage de programmation ?",
    su_f_language_ph: "Python, JavaScript, Java…",
    su_f_origin: "De quel pays êtes-vous originaire ?",
    su_f_origin_ph: "Canada, Inde, Brésil…",
    su_cta: "Créer le profil",
    su_loading: "Création du profil…",
    su_conflict: "Ce courriel possède déjà un profil network.yaml. Utilisez le flux d’enregistrement avec ce courriel.",
    // profile
    prof_eyebrow: "Profil",
    prof_loading: "Chargement du profil…",
    prof_attrs: "Attributs du profil",
    prof_events: "Événements assistés",
    prof_no_events: "Aucun enregistrement.",
    // attribute labels
    attr_role: "Rôle / titre",
    attr_company: "Entreprise / équipe",
    attr_education: "Éducation",
    attr_editor: "Éditeur de code",
    attr_os: "Système d’exploitation",
    attr_language: "Premier langage",
    attr_region: "Pays d’origine",
    // check-in
    ci_eyebrow: "Enregistrement",
    ci_h1: "Rejoignez cette branche.",
    ci_f_email: "Quel courriel utilisez-vous pour l’enregistrement ?",
    ci_f_email_ph: "vous@exemple.com",
    ci_cta: "Continuer",
    ci_checking: "Vérification du répertoire…",
    ci_found: "Profil trouvé. Confirmez l’enregistrement.",
    ci_confirm: "Confirmer l’enregistrement",
    // new event
    ev_eyebrow: "Créer un événement",
    ev_h1: "Préparez le prochain point de branchement.",
    ev_f_name: "Comment s’appelle cet événement ?",
    ev_f_name_ph: "Soirée après le Cloud Summit",
    ev_f_location: "Où se déroule-t-il ?",
    ev_f_date: "Quand commence-t-il ?",
    ev_f_org: "Quel courriel d’organisateur gère cet événement ?",
    ev_f_org_ph: "organisateur@exemple.com",
    ev_f_desc: "Que doivent savoir les participants avant de scanner ?",
    ev_cta: "Générer le QR d’enregistrement",
    ev_ready: "Événement prêt.",
    ev_creating: "Création de l’événement…",
    ev_qr_eyebrow: "Lien d’enregistrement",
    ev_qr_open: "Ouvrir la page d’enregistrement",
    ev_graph_loading: "Chargement du graphe communautaire…",
    // verdict
    verd_eyebrow: "Verdict IA",
    verd_loading: "Évaluation de la concurrence…",
  },
};

const LangCtx = createContext({ lang: "en", setLang: () => {} });

function useLang() {
  const { lang } = useContext(LangCtx);
  return useCallback((key, ...args) => {
    const val = T[lang]?.[key] ?? T.en[key] ?? key;
    return typeof val === "function" ? val(...args) : val;
  }, [lang]);
}

// ── profile attribute definitions ─────────────────────────────────────────────

const profileAttributes = [
  { key: "role", labelKey: "attr_role" },
  { key: "company", labelKey: "attr_company" },
  { key: "education", labelKey: "attr_education" },
  { key: "editor", labelKey: "attr_editor" },
  { key: "os", labelKey: "attr_os" },
  { key: "first_programming_language", labelKey: "attr_language" },
  { key: "country_of_origin", labelKey: "attr_region" },
];

const demoGraphUsers = [
  { id: "demo-1", name: "Maya Chen", role: "Frontend Engineer", company: "Cloudflare", education: "UBC", editor: "VS Code", os: "macOS", first_programming_language: "JavaScript", country_of_origin: "Canada" },
  { id: "demo-2", name: "Arjun Patel", role: "Platform Engineer", company: "Shopify", education: "SFU", editor: "Neovim", os: "Linux", first_programming_language: "Python", country_of_origin: "India" },
  { id: "demo-3", name: "Sofia Martinez", role: "Data Engineer", company: "Elastic", education: "BCIT", editor: "VS Code", os: "Linux", first_programming_language: "Java", country_of_origin: "Mexico" },
  { id: "demo-4", name: "Noah Williams", role: "Founder", company: "Independent", education: "UBC", editor: "Cursor", os: "macOS", first_programming_language: "Python", country_of_origin: "Canada" },
  { id: "demo-5", name: "Leila Haddad", role: "Security Engineer", company: "Microsoft", education: "SFU", editor: "IntelliJ", os: "Windows", first_programming_language: "C++", country_of_origin: "Lebanon" },
  { id: "demo-6", name: "Kenji Sato", role: "Backend Engineer", company: "Amazon", education: "UBC", editor: "Neovim", os: "Linux", first_programming_language: "Go", country_of_origin: "Japan" },
  { id: "demo-7", name: "Ava Johnson", role: "Product Designer", company: "Hootsuite", education: "Emily Carr", editor: "VS Code", os: "macOS", first_programming_language: "HTML", country_of_origin: "Canada" },
  { id: "demo-8", name: "Ibrahim Okafor", role: "ML Engineer", company: "Cohere", education: "Waterloo", editor: "Jupyter", os: "Linux", first_programming_language: "Python", country_of_origin: "Nigeria" },
  { id: "demo-9", name: "Emma Dubois", role: "Developer Advocate", company: "Elastic", education: "McGill", editor: "VS Code", os: "macOS", first_programming_language: "Ruby", country_of_origin: "France" },
  { id: "demo-10", name: "Lucas Nguyen", role: "Full Stack Engineer", company: "Startup", education: "BCIT", editor: "WebStorm", os: "Windows", first_programming_language: "JavaScript", country_of_origin: "Vietnam" },
  { id: "demo-11", name: "Priya Sharma", role: "Cloud Architect", company: "Google", education: "UBC", editor: "VS Code", os: "Linux", first_programming_language: "Java", country_of_origin: "India" },
  { id: "demo-12", name: "Owen Clarke", role: "DevOps Engineer", company: "Telus", education: "SFU", editor: "Neovim", os: "Linux", first_programming_language: "Bash", country_of_origin: "Ireland" },
  { id: "demo-13", name: "Fatima Alami", role: "Student", company: "UBC", education: "UBC", editor: "VS Code", os: "macOS", first_programming_language: "Python", country_of_origin: "Morocco" },
  { id: "demo-14", name: "Diego Silva", role: "Mobile Engineer", company: "Clio", education: "BCIT", editor: "Xcode", os: "macOS", first_programming_language: "Swift", country_of_origin: "Brazil" },
  { id: "demo-15", name: "Grace Kim", role: "Backend Engineer", company: "Stripe", education: "Waterloo", editor: "IntelliJ", os: "Linux", first_programming_language: "Kotlin", country_of_origin: "South Korea" },
];

function App() {
  const [lang, setLang] = useState(() => localStorage.getItem("lb_lang") ?? "en");

  function toggleLang() {
    const next = lang === "en" ? "fr" : "en";
    localStorage.setItem("lb_lang", next);
    setLang(next);
  }

  return (
    <LangCtx.Provider value={{ lang, setLang: toggleLang }}>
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
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Shell>
      </Router>
    </LangCtx.Provider>
  );
}

function Shell({ children }) {
  const location = useLocation();
  const { lang, setLang: toggleLang } = useContext(LangCtx);
  const t = useLang();
  const hasSession = Boolean(getStoredUserId());
  const showNav = ["/network", "/search"].includes(location.pathname)
    || location.pathname.startsWith("/profile/");

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <Link className="brand" to="/">
          <strong className="brand-wordmark">network.yaml<span className="brand-cursor" aria-hidden="true">▊</span></strong>
        </Link>
        <div className="topbar-right">
          {showNav && (
            <nav>
              <Link to="/search">{t("nav_search")}</Link>
              <Link to={hasSession ? "/network" : "/"}>{t("nav_network")}</Link>
            </nav>
          )}
          <button className="lang-toggle" type="button" onClick={toggleLang} aria-label="Toggle language">
            {lang === "en" ? "FR" : "EN"}
          </button>
        </div>
      </header>
      {children}
      <AppFooter />
    </div>
  );
}

function AppFooter() {
  const t = useLang();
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

function LandingPage() {
  const t = useLang();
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

function NetworkPage() {
  const navigate = useNavigate();
  const t = useLang();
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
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

function SearchPage() {
  const navigate = useNavigate();
  const t = useLang();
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
  const t = useLang();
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
    setStatus(t("su_loading"));

    try {
      const user = await api.createUser(form);
      onCreated(user);
    } catch (error) {
      if (error.status === 409) {
        setStatus(t("su_conflict"));
        return;
      }
      setStatus(error.message);
    }
  }

  return (
    <section className="form-card signup-card">
      <button className="form-back" type="button" onClick={onClose}>{t("su_back")}</button>
      <p className="eyebrow">{t("su_eyebrow")}</p>
      <h1>{t("su_h1")}</h1>
      <form onSubmit={submit}>
        <Field label={t("su_f_name")} name="name" onChange={updateField} placeholder={t("su_f_name_ph")} required value={form.name} />
        <Field label={t("su_f_email")} name="email" onChange={updateField} placeholder={t("su_f_email_ph")} required type="email" value={form.email} />
        <Field label={t("su_f_role")} name="role" onChange={updateField} placeholder={t("su_f_role_ph")} required value={form.role} />
        <Field label={t("su_f_company")} name="company" onChange={updateField} placeholder={t("su_f_company_ph")} required value={form.company} />
        <Field label={t("su_f_education")} name="education" onChange={updateField} placeholder={t("su_f_education_ph")} required value={form.education} />
        <Field label={t("su_f_editor")} name="editor" onChange={updateField} placeholder={t("su_f_editor_ph")} required value={form.editor} />
        <Field label={t("su_f_os")} name="os" onChange={updateField} placeholder={t("su_f_os_ph")} required value={form.os} />
        <Field label={t("su_f_language")} name="first_programming_language" onChange={updateField} placeholder={t("su_f_language_ph")} required value={form.first_programming_language} />
        <Field label={t("su_f_origin")} name="country_of_origin" onChange={updateField} placeholder={t("su_f_origin_ph")} required value={form.country_of_origin} />
        <button className="primary-cta" type="submit">{t("su_cta")}</button>
        {status && <p className="form-status">{status}</p>}
      </form>
    </section>
  );
}

function ProfilePage() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [eventsById, setEventsById] = useState({});
  const t = useLang();
  const [status, setStatus] = useState("");
  const [verdict, setVerdict] = useState(null);
  const [verdictLoading, setVerdictLoading] = useState(false);
  const [viewerUser, setViewerUser] = useState(null);
  const [profileRelatedUsers, setProfileRelatedUsers] = useState([]);

  const storedUserId = getStoredUserId();
  const storedEmail = window.localStorage.getItem("localBranchUserEmail");
  const isOwnProfile = storedUserId === userId;

  useEffect(() => {
    let ignore = false;

    async function loadProfile() {
      try {
        const [data, events, viewer, related] = await Promise.all([
          api.getUser(userId),
          api.listEvents().catch(() => []),
          storedUserId && storedUserId !== userId ? api.getUser(storedUserId).catch(() => null) : Promise.resolve(null),
          api.relatedUsers(userId).catch(() => []),
        ]);
        if (!ignore) {
          setUser(data);
          setViewerUser(viewer);
          setProfileRelatedUsers(related);
          setEventsById(Object.fromEntries(events.map((event) => [event.id, event])));
          setStatus("");

          if (!isOwnProfile && storedEmail && data.email && storedEmail !== data.email) {
            setVerdictLoading(true);
            api.compareUsers(storedEmail, data.email)
              .then((result) => { if (!ignore) { setVerdict(result.summary); setVerdictLoading(false); } })
              .catch(() => { if (!ignore) setVerdictLoading(false); });
          }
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
  }, [userId, isOwnProfile, storedEmail, storedUserId]);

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
              <p className="eyebrow">{t("prof_eyebrow")}</p>
              <h1>{user.name ?? user.title ?? "network.yaml member"}</h1>
              <p>{[user.role, user.company, user.education].filter(Boolean).join(" • ")}</p>
            </div>
          </>
        ) : (
          <h1>{status || t("prof_loading")}</h1>
        )}
      </section>
      {user && (
        <section className="profile-grid">
          <article className="profile-attributes-card yaml-profile-card">
            <ConfigYamlCard user={user} viewerUser={viewerUser} />
          </article>
          <article>
            <h2>{t("prof_events")}</h2>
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
              <p>{t("prof_no_events")}</p>
            )}
          </article>
        </section>
      )}
      {user && (
        <section className="profile-graph-section">
          <article className="profile-graph-copy">
            <p className="eyebrow">network</p>
            <h2>{isOwnProfile ? "your graph" : `${user.name}'s graph`}</h2>
            <p>Shared values pulled into a readable graph so the cluster stays fast.</p>
          </article>
          <section className="profile-graph-stage">
            <ForceGraph2D
              centerUser={user}
              users={profileRelatedUsers}
              onSelect={(selected) => {
                if (selected?.id) {
                  navigate(`/profile/${selected.id}`);
                }
              }}
            />
          </section>
        </section>
      )}
      {verdictLoading && (
        <div className="profile-verdict loading">
          <p className="eyebrow">{t("verd_eyebrow")}</p>
          <p className="profile-verdict-text">{t("verd_loading")}</p>
        </div>
      )}
      {verdict && (
        <div className="profile-verdict">
          <p className="eyebrow">{t("verd_eyebrow")}</p>
          <p className="profile-verdict-text">"{verdict}"</p>
        </div>
      )}
    </main>
  );
}

function CheckinPage() {
  const { eventId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const t = useLang();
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
      setStatus(t("ci_checking"));
      try {
        const result = await api.verifyEmail(initialEmail, eventId);
        if (!ignore) {
          if (!result.exists) {
            navigate(`/signup?event_id=${eventId}&email=${encodeURIComponent(initialEmail)}`);
            return;
          }

          setVerification(result);
          setStatus(t("ci_found"));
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
  }, [eventId, initialEmail, navigate]); // eslint-disable-line react-hooks/exhaustive-deps

  async function verify(event) {
    event.preventDefault();
    setStatus(t("ci_checking"));

    try {
      const result = await api.verifyEmail(email, eventId);
      if (!result.exists) {
        navigate(`/signup?event_id=${eventId}&email=${encodeURIComponent(email)}`);
        return;
      }

      setVerification(result);
      setStatus(t("ci_found"));
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function confirm() {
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
        <p className="eyebrow">{t("ci_eyebrow")}</p>
        <h1>{t("ci_h1")}</h1>
        <p className="lede small">Event ID: <code>{eventId}</code></p>
        <form onSubmit={verify}>
          <Field label={t("ci_f_email")} name="email" onChange={(event) => setEmail(event.target.value)} placeholder={t("ci_f_email_ph")} required type="email" value={email} />
          <button className="primary-cta" type="submit">{t("ci_cta")}</button>
        </form>
        {status && <p className="form-status">{status}</p>}
        {verification?.exists && (
          <button className="secondary-cta wide" type="button" onClick={confirm}>
            {t("ci_confirm")}
          </button>
        )}
      </section>
    </main>
  );
}

function ForceGraph2D({ users, centerUser = null, onSelect }) {
  const containerRef = useRef(null);
  const [hoveredNode, setHoveredNode] = useState(null);
  const [tooltip, setTooltip] = useState({ x: 0, y: 0 });

  const graphUsers = useMemo(() => {
    const byId = new Map();
    const normalizedCenter = centerUser ? normalizeUsers([centerUser])[0] : null;
    const normalizedUsers = normalizeUsers(users);

    [normalizedCenter ? { ...normalizedCenter, isCenter: true } : null, ...normalizedUsers]
      .filter(Boolean)
      .forEach((user) => {
        const id = user.id || user.email || user.name;
        if (id && !byId.has(id)) {
          byId.set(id, { ...user, id });
        }
      });

    return [...byId.values()].slice(0, 64);
  }, [centerUser, users]);

  const layout = useMemo(() => {
    if (!graphUsers.length) {
      return { nodes: [], links: [] };
    }

    const width = 1080;
    const height = 640;
    const centerId = centerUser ? graphUsers[0]?.id : null;
    const nodes = graphUsers.map((user, index) => ({
      id: user.id,
      user,
      isCenter: user.isCenter,
      radius: user.isCenter ? 38 : 27,
      x: width / 2 + Math.cos(index * 2.399963229728653) * 160,
      y: height / 2 + Math.sin(index * 2.399963229728653) * 120,
    }));

    const links = [];
    if (centerId) {
      for (let i = 1; i < graphUsers.length; i += 1) {
        const shared = sharedProfileAttributes(graphUsers[0], graphUsers[i]);
        links.push({
          source: centerId,
          target: graphUsers[i].id,
          weight: Math.max(shared.length, 1),
          shared,
        });
      }
    }

    for (let i = centerId ? 1 : 0; i < graphUsers.length; i += 1) {
      for (let j = i + 1; j < graphUsers.length; j += 1) {
        const shared = sharedProfileAttributes(graphUsers[i], graphUsers[j]);
        if (shared.length > 0) {
          links.push({
            source: graphUsers[i].id,
            target: graphUsers[j].id,
            weight: shared.length,
            shared,
          });
        }
      }
    }

    const nodeById = new Map(nodes.map((node) => [node.id, node]));
    const visibleLinks = links
      .sort((a, b) => b.weight - a.weight)
      .slice(0, centerId ? 180 : 120);

    if (centerId && nodeById.has(centerId)) {
      const node = nodeById.get(centerId);
      node.fx = width / 2;
      node.fy = height / 2;
    }

    const simulation = d3.forceSimulation(nodes)
      .force("link", d3.forceLink(visibleLinks)
        .id((node) => node.id)
        .distance((link) => Math.max(88, 245 - link.weight * 32))
        .strength((link) => Math.min(0.72, 0.22 + link.weight * 0.11)))
      .force("charge", d3.forceManyBody().strength((node) => (node.isCenter ? -920 : -430)))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collide", d3.forceCollide((node) => node.radius + 16).iterations(3))
      .stop();

    simulation.tick(220);
    simulation.stop();

    return {
      nodes: nodes.map((node) => ({
        ...node,
        x: Math.max(58, Math.min(width - 58, node.x)),
        y: Math.max(58, Math.min(height - 58, node.y)),
      })),
      links: visibleLinks.map((link) => ({
        ...link,
        sourceId: typeof link.source === "object" ? link.source.id : link.source,
        targetId: typeof link.target === "object" ? link.target.id : link.target,
      })),
    };
  }, [centerUser, graphUsers]);

  const nodeById = useMemo(() => new Map(layout.nodes.map((node) => [node.id, node])), [layout.nodes]);

  function updateTooltip(event) {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setTooltip({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    });
  }

  return (
    <div className="force-graph" ref={containerRef}>
      <svg className="force-graph-svg" viewBox="0 0 1080 640" role="img" aria-label="Shared-values network graph">
        <defs>
          <filter id="node-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="7" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g className="force-links">
          {layout.links.map((link, index) => {
            const source = nodeById.get(link.sourceId);
            const target = nodeById.get(link.targetId);
            if (!source || !target) return null;
            return (
              <line
                key={`${link.sourceId}-${link.targetId}-${index}`}
                className="force-link"
                x1={source.x}
                y1={source.y}
                x2={target.x}
                y2={target.y}
                style={{
                  strokeWidth: Math.min(4, 1.1 + link.weight * 0.55),
                  opacity: Math.min(0.62, 0.2 + link.weight * 0.08),
                }}
              >
                <title>{link.shared?.length ? `Shared: ${link.shared.map(yamlKeyForAttribute).join(", ")}` : "Connected"}</title>
              </line>
            );
          })}
        </g>
        <g className="force-nodes">
          {layout.nodes.map((node) => (
            <g
              key={node.id}
              className={`force-node ${node.isCenter ? "is-center" : ""} ${hoveredNode?.id === node.id ? "is-hovered" : ""}`}
              role="button"
              tabIndex={0}
              transform={`translate(${node.x} ${node.y})`}
              onClick={() => onSelect?.(node.user)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelect?.(node.user);
                }
              }}
              onMouseEnter={(event) => {
                setHoveredNode(node);
                updateTooltip(event);
              }}
              onMouseMove={updateTooltip}
              onMouseLeave={() => setHoveredNode(null)}
            >
              <circle className="force-node-halo" r={node.radius + 12} />
              <circle className="force-node-shell" r={node.radius} />
              <text className="force-node-label" textAnchor="middle" dominantBaseline="central">
                {initials(node.user.name ?? node.user.email ?? "LB")}
              </text>
            </g>
          ))}
        </g>
      </svg>
      {hoveredNode && (
        <div className="force-graph-tooltip" style={{ left: tooltip.x, top: tooltip.y }}>
          <strong>{hoveredNode.user.name}</strong>
          <span>{[hoveredNode.user.role, hoveredNode.user.company].filter(Boolean).join(" · ")}</span>
        </div>
      )}
      {!layout.nodes.length && <p className="force-graph-loading">No nodes yet.</p>}
    </div>
  );
}

function ThreeForceGraph3D({
  users,
  centerUser = null,
  includeDemo = false,
  variant = "embedded",
  onSelect,
}) {
  const mountRef = useRef(null);
  const tooltipRef = useRef(null);
  const t = useLang();
  const graphUsers = useMemo(() => {
    const byId = new Map();
    const normalizedCenter = centerUser ? normalizeUsers([centerUser])[0] : null;
    const realUsers = normalizeUsers(users);
    const fallbackUsers = includeDemo && realUsers.length + (normalizedCenter ? 1 : 0) < 15 ? demoGraphUsers : [];
    [normalizedCenter ? { ...normalizedCenter, isCenter: true } : null, ...realUsers, ...fallbackUsers]
      .filter(Boolean)
      .forEach((user) => {
      const id = user.id || user.email || user.name;
      if (id && !byId.has(id)) {
        byId.set(id, { ...user, id });
      }
    });
    return [...byId.values()].slice(0, 72);
  }, [centerUser, includeDemo, users]);

  useEffect(() => {
    const el = mountRef.current;
    const tooltip = tooltipRef.current;
    if (!el) return;

    const width = Math.max(el.clientWidth || window.innerWidth, 320);
    const height = Math.max(el.clientHeight || window.innerHeight, 320);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 2000);
    camera.position.set(0, 0, 340);

    const renderer = new THREE.WebGLRenderer({
      antialias: window.devicePixelRatio <= 1.5,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    el.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.72));
    const key = new THREE.DirectionalLight(0x84ffb8, 1.1);
    key.position.set(1, 2, 2);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x4480ff, 0.35);
    fill.position.set(-1, -1, -1);
    scene.add(fill);

    const graphRoot = new THREE.Group();
    scene.add(graphRoot);

    const nodeData = graphUsers.map((user, index) => {
      const radius = 86 + (index % 5) * 18;
      const angle = index * 2.399963229728653;
      const y = ((index / Math.max(graphUsers.length - 1, 1)) - 0.5) * 170;
      const ring = Math.sqrt(Math.max(radius * radius - y * y * 0.34, 20));
      return {
        user,
        x: Math.cos(angle) * ring,
        y,
        z: Math.sin(angle) * ring,
        vx: 0,
        vy: 0,
        vz: 0,
      };
    });

    const edgeData = [];
    for (let i = 0; i < graphUsers.length; i += 1) {
      for (let j = i + 1; j < graphUsers.length; j += 1) {
        const shared = sharedProfileAttributes(graphUsers[i], graphUsers[j]);
        if (shared.length > 0) {
          edgeData.push({ i, j, weight: shared.length });
        }
      }
    }
    edgeData.sort((a, b) => b.weight - a.weight);
    const visibleEdges = edgeData.slice(0, 220);

    const REPULSION = 1800;
    const ATTRACTION = 0.012;
    const CENTERING = 0.018;
    const DAMPING = 0.74;
    const layoutTicks = Math.min(90, Math.max(32, nodeData.length * 2));

    for (let tick = 0; tick < layoutTicks; tick += 1) {
      const alpha = 1 - tick / layoutTicks;
      for (let i = 0; i < nodeData.length; i += 1) {
        for (let j = i + 1; j < nodeData.length; j += 1) {
          const dx = nodeData[j].x - nodeData[i].x;
          const dy = nodeData[j].y - nodeData[i].y;
          const dz = nodeData[j].z - nodeData[i].z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.01;
          const force = (REPULSION * alpha) / (dist * dist);
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          const fz = (dz / dist) * force;
          nodeData[i].vx -= fx;
          nodeData[i].vy -= fy;
          nodeData[i].vz -= fz;
          nodeData[j].vx += fx;
          nodeData[j].vy += fy;
          nodeData[j].vz += fz;
        }
      }
      for (const edge of visibleEdges) {
        const a = nodeData[edge.i];
        const b = nodeData[edge.j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const strength = ATTRACTION * edge.weight * alpha;
        a.vx += dx * strength;
        a.vy += dy * strength;
        a.vz += dz * strength;
        b.vx -= dx * strength;
        b.vy -= dy * strength;
        b.vz -= dz * strength;
      }
      for (const node of nodeData) {
        node.vx = (node.vx - node.x * CENTERING) * DAMPING;
        node.vy = (node.vy - node.y * CENTERING) * DAMPING;
        node.vz = (node.vz - node.z * CENTERING) * DAMPING;
        node.x += node.vx;
        node.y += node.vy;
        node.z += node.vz;
      }
    }

    const sphereGeo = new THREE.SphereGeometry(5.2, 12, 12);
    const nodeMat = new THREE.MeshPhongMaterial({
      color: 0x59f0c8,
      emissive: 0x12372c,
      emissiveIntensity: 0.48,
      shininess: 78,
    });
    const nodeMesh = new THREE.InstancedMesh(sphereGeo, nodeMat, nodeData.length);
    const matrix = new THREE.Matrix4();
    const scale = new THREE.Vector3();
    const baseColor = new THREE.Color(0x59f0c8);
    const realColor = new THREE.Color(0xf3c969);
    const hoverColor = new THREE.Color(0xffffff);
    nodeData.forEach((node, index) => {
      const sharedWeight = visibleEdges.reduce((total, edge) => (
        edge.i === index || edge.j === index ? total + edge.weight : total
      ), 0);
      const size = node.user.isCenter ? 1.28 : 0.72 + Math.min(sharedWeight, 12) * 0.045;
      scale.setScalar(size);
      matrix.compose(
        new THREE.Vector3(node.x, node.y, node.z),
        new THREE.Quaternion(),
        scale,
      );
      nodeMesh.setMatrixAt(index, matrix);
      nodeMesh.setColorAt(index, node.user.isCenter ? new THREE.Color(0xfa4e79) : node.user.id?.startsWith("demo-") ? baseColor : realColor);
    });
    nodeMesh.instanceMatrix.needsUpdate = true;
    if (nodeMesh.instanceColor) {
      nodeMesh.instanceColor.needsUpdate = true;
    }
    graphRoot.add(nodeMesh);

    const glowGeo = new THREE.SphereGeometry(9.5, 18, 18);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const hoverGlow = new THREE.Mesh(glowGeo, glowMat);
    hoverGlow.visible = false;
    graphRoot.add(hoverGlow);

    const edgePositions = new Float32Array(visibleEdges.length * 6);
    visibleEdges.forEach((edge, index) => {
      const a = nodeData[edge.i];
      const b = nodeData[edge.j];
      const offset = index * 6;
      edgePositions.set([a.x, a.y, a.z, b.x, b.y, b.z], offset);
    });
    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute("position", new THREE.BufferAttribute(edgePositions, 3));
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x4fe0c2,
      transparent: true,
      opacity: visibleEdges.length > 150 ? 0.24 : 0.34,
    });
    const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
    graphRoot.add(edgeLines);

    const starCount = 180;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      const radius = 260 + (i % 7) * 34;
      const angle = i * 2.399963229728653;
      starPositions.set([
        Math.cos(angle) * radius,
        ((i % 29) - 14) * 10,
        Math.sin(angle) * radius,
      ], i * 3);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x84a7ff,
      size: 1.5,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    let isDragging = false;
    let prevMouse = { x: 0, y: 0 };
    let targetRotationX = -0.18;
    let targetRotationY = 0.34;
    let orbitRadius = 340;
    let hoveredIndex = null;
    const pointer = new THREE.Vector2(99, 99);
    const raycaster = new THREE.Raycaster();

    function setHoveredNode(nextIndex, event) {
      if (hoveredIndex === nextIndex && !event) {
        return;
      }

      if (hoveredIndex !== null && nodeMesh.instanceColor) {
        const previousNode = nodeData[hoveredIndex];
        nodeMesh.setColorAt(hoveredIndex, previousNode.user.isCenter ? new THREE.Color(0xfa4e79) : previousNode.user.id?.startsWith("demo-") ? baseColor : realColor);
      }

      hoveredIndex = nextIndex;

      if (hoveredIndex === null) {
        hoverGlow.visible = false;
        el.classList.remove("is-node-hovered");
        if (tooltip) {
          tooltip.classList.remove("visible");
        }
      } else {
        const node = nodeData[hoveredIndex];
        nodeMesh.setColorAt(hoveredIndex, hoverColor);
        hoverGlow.position.set(node.x, node.y, node.z);
        hoverGlow.visible = true;
        el.classList.add("is-node-hovered");
        if (tooltip && event) {
          tooltip.textContent = node.user.name || node.user.email || "Local Branch member";
          tooltip.style.left = `${event.clientX}px`;
          tooltip.style.top = `${event.clientY}px`;
          tooltip.classList.add("visible");
        }
      }

      if (nodeMesh.instanceColor) {
        nodeMesh.instanceColor.needsUpdate = true;
      }
    }

    function updatePointer(event) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    }

    function updateHover(event) {
      if (isDragging) {
        return;
      }
      updatePointer(event);
      raycaster.setFromCamera(pointer, camera);
      const [hit] = raycaster.intersectObject(nodeMesh, false);
      if (hit?.instanceId !== undefined) {
        setHoveredNode(hit.instanceId, event);
      } else {
        setHoveredNode(null, event);
      }
    }

    const onPointerDown = (e) => { isDragging = true; prevMouse = { x: e.clientX, y: e.clientY }; };
    const onPointerMove = (e) => {
      if (!isDragging) {
        updateHover(e);
        return;
      }
      targetRotationY += (e.clientX - prevMouse.x) * 0.006;
      targetRotationX += (e.clientY - prevMouse.y) * 0.006;
      targetRotationX = Math.max(-1.1, Math.min(1.1, targetRotationX));
      prevMouse = { x: e.clientX, y: e.clientY };
      setHoveredNode(null, e);
    };
    const onPointerLeave = (e) => { setHoveredNode(null, e); };
    const onPointerUp = () => { isDragging = false; };
    const onClick = (event) => {
      updatePointer(event);
      raycaster.setFromCamera(pointer, camera);
      const [hit] = raycaster.intersectObject(nodeMesh, false);
      if (hit?.instanceId !== undefined && onSelect) {
        onSelect(nodeData[hit.instanceId].user);
      }
    };
    const onWheel = (e) => { orbitRadius = Math.max(160, Math.min(620, orbitRadius + e.deltaY * 0.28)); };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);
    renderer.domElement.addEventListener("click", onClick);
    window.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: true });

    let animId;
    function animate() {
      animId = requestAnimationFrame(animate);
      targetRotationY += isDragging ? 0 : 0.0018;
      graphRoot.rotation.x += (targetRotationX - graphRoot.rotation.x) * 0.08;
      graphRoot.rotation.y += (targetRotationY - graphRoot.rotation.y) * 0.08;
      stars.rotation.y += 0.0006;
      camera.position.z += (orbitRadius - camera.position.z) * 0.08;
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
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      renderer.domElement.removeEventListener("click", onClick);
      window.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
      sphereGeo.dispose();
      nodeMat.dispose();
      glowGeo.dispose();
      glowMat.dispose();
      edgeGeo.dispose();
      edgeMat.dispose();
      starGeo.dispose();
      starMat.dispose();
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
  }, [graphUsers, onSelect]);

  return (
    <div className={`three-graph-wrapper ${variant}`}>
      <div ref={mountRef} className="three-graph-container" />
      <div ref={tooltipRef} className="three-graph-tooltip" />
      {graphUsers.length === 0 && <p className="three-graph-loading">{t("ev_graph_loading")}</p>}
    </div>
  );
}

function NewEventPage() {
  const t = useLang();
  const [status, setStatus] = useState("");
  const [event, setEvent] = useState(null);
  const [qrCode, setQrCode] = useState("");
  const [users, setUsers] = useState([]);
  const usersSignatureRef = useRef("");
  const [form, setForm] = useState({
    name: "",
    description: "",
    location: "Vancouver, BC",
    date: "",
    organizer_email: "",
  });

  useEffect(() => {
    if (!qrCode) return;

    let ignore = false;

    async function refreshUsers() {
      try {
        const nextUsers = await api.searchUsers("", 100);
        const signature = nextUsers
          .map((user) => `${user.id}:${user.updated_at ?? user.updatedAt ?? ""}`)
          .sort()
          .join("|");

        if (!ignore && signature && signature !== usersSignatureRef.current) {
          usersSignatureRef.current = signature;
          setUsers(nextUsers);
        }
      } catch {
        // Keep the demo graph alive if Elastic is temporarily unavailable.
      }
    }

    refreshUsers();
    const intervalId = window.setInterval(refreshUsers, 3500);
    return () => {
      ignore = true;
      window.clearInterval(intervalId);
    };
  }, [qrCode]);

  function updateField(nextEvent) {
    const { name, value } = nextEvent.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submit(nextEvent) {
    nextEvent.preventDefault();
    setStatus(t("ev_creating"));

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
        <ThreeForceGraph3D users={users} includeDemo variant="fullscreen" />
        <aside className="qr-overlay">
          <p className="eyebrow">{t("ev_qr_eyebrow")}</p>
          <h2 className="qr-overlay-title">{event.name}</h2>
          <img alt={`QR code for ${event.name}`} src={qrCode} />
          <code>{event.absoluteUrl}</code>
          <Link className="secondary-cta wide" to={event.checkin_url}>
            {t("ev_qr_open")}
          </Link>
        </aside>
      </>
    );
  }

  return (
    <main className="event-page page-enter">
      <section className="form-card">
        <p className="eyebrow">{t("ev_eyebrow")}</p>
        <h1>{t("ev_h1")}</h1>
        <form onSubmit={submit}>
          <Field label={t("ev_f_name")} name="name" onChange={updateField} placeholder={t("ev_f_name_ph")} required value={form.name} />
          <Field label={t("ev_f_location")} name="location" onChange={updateField} required value={form.location} />
          <Field label={t("ev_f_date")} name="date" onChange={updateField} type="datetime-local" value={form.date} />
          <Field label={t("ev_f_org")} name="organizer_email" onChange={updateField} placeholder={t("ev_f_org_ph")} required type="email" value={form.organizer_email} />
          <label className="field field-full">
            <span>{t("ev_f_desc")}</span>
            <textarea name="description" onChange={updateField} value={form.description} />
          </label>
          <button className="primary-cta" type="submit">{t("ev_cta")}</button>
          {status && <p className="form-status">{status}</p>}
        </form>
      </section>
    </main>
  );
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

function ConfigYamlCard({ user, viewerUser }) {
  const shared = viewerUser ? sharedProfileAttributes(viewerUser, user) : [];
  const verdict = compatibilityVerdict(shared.length);
  const rows = [
    ["name", user.name],
    ["role", user.role],
    ["company", user.company],
    ["alma_mater", user.education],
    ["editor", user.editor],
    ["os", user.os],
    ["first_language", user.first_programming_language],
    ["region", user.country_of_origin],
  ];

  return (
    <pre className="yaml-card" aria-label={`${user.name}'s config.yaml`}>
      <span className="yaml-comment"># config.yaml</span>{"\n"}
      {rows.map(([key, value]) => (
        <span key={key}>
          <span className="yaml-key">{key}:</span>
          <span className="yaml-value">{padYamlValue(value || "—")}</span>{"\n"}
        </span>
      ))}
      {viewerUser && (
        <>
          {"\n"}<span className="yaml-comment"># shared with you</span>{"\n"}
          <span className="yaml-key">matches:</span>{"\n"}
          {shared.length ? shared.map((key) => (
            <span key={key}>
              {"  - "}<span className="yaml-key">{yamlKeyForAttribute(key)}:</span>
              <span className="yaml-value"> {user[key]}</span>{"\n"}
            </span>
          )) : <span>  []{"\n"}</span>}
          {"\n"}<span className="yaml-comment"># verdict</span>{"\n"}
          <span className="yaml-key">compatibility:</span>
          <span className="yaml-value"> {verdict}</span>
        </>
      )}
    </pre>
  );
}

function AttributeGrid({ user, compact = false }) {
  const t = useLang();
  return (
    <div className={`attribute-grid ${compact ? "compact" : ""}`}>
      {profileAttributes.map((attribute) => (
        <div key={attribute.key} className="attribute-pill">
          <span>{t(attribute.labelKey)}</span>
          <strong>{user[attribute.key] || "—"}</strong>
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

function yamlKeyForAttribute(key) {
  return {
    education: "alma_mater",
    first_programming_language: "first_language",
    country_of_origin: "region",
  }[key] ?? key;
}

function padYamlValue(value) {
  return `${" ".repeat(16)}${value}`.slice(-Math.max(String(value).length + 1, 16));
}

function compatibilityVerdict(sharedCount) {
  if (sharedCount >= 5) return "are you the same person";
  if (sharedCount >= 4) return "suspicious";
  if (sharedCount === 3) return "high";
  if (sharedCount === 2) return "promising";
  if (sharedCount === 1) return "cordial";
  return "theoretical";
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
