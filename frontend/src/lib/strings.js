// All user-facing copy lives here so it can be edited (or translated later) in one place.

const strings = {
  // nav
  nav_search: "search",
  nav_network: "network",
  footer_ok: "network.yaml · healthy",
  footer_bad: "network.yaml · degraded — but we're on it.",
  // landing
  land_eyebrow: "network.yaml",
  land_h1: "Networking, but indexed.",
  land_lede: "Scan the event QR shown by the organizer to deploy your config into the cluster.",
  // network
  net_eyebrow: "network",
  net_h1: "your network",
  net_loading: "Loading your network...",
  net_connections: (n) => `Found ${n} match${n !== 1 ? "es" : ""}.`,
  net_empty: "No matches yet. Either you're early, or your config is very unique.",
  // search
  srch_eyebrow: "search",
  srch_h1: "search the cluster",
  srch_placeholder: "search by name, company, role, anything...",
  srch_idle: "Type a name, company, or role.",
  srch_enter: "Missing query. Give us something to search for.",
  srch_searching: "Searching...",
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
  su_cta: "Deploy →",
  su_loading: "Creating your profile...",
  su_conflict: "You're already in the cluster. Welcome back.",
  // profile
  prof_eyebrow: "config.yaml",
  prof_loading: "Loading config...",
  prof_events: "Events attended",
  prof_no_events: "No check-ins yet.",
  // attribute labels
  attr_role: "Role / job title",
  attr_company: "Company / team",
  attr_education: "Education",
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
  ev_f_name_ph: "e.g. Founders & Engineers Mixer",
  ev_f_location: "Where is it happening?",
  ev_f_date: "When does it start?",
  ev_f_org: "What organizer email owns this event?",
  ev_f_org_ph: "organizer@example.com",
  ev_f_desc: "What should attendees know before they scan?",
  ev_cta: "Generate check-in QR",
  ev_creating: "Creating event...",
  ev_qr_eyebrow: "Check-in link",
  ev_qr_open: "Open check-in page",
  ev_graph_loading: "Waiting for attendees to check in…",
  // verdict
  verd_eyebrow: "verdict",
  verd_loading: "Calculating shared values...",
};

export function t(key, ...args) {
  const value = strings[key] ?? key;
  return typeof value === "function" ? value(...args) : value;
}
