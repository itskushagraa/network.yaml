// Single source of truth for which profile fields exist, how they're labelled,
// and how two profiles are matched. Swap these out when the resume/interest
// based profile lands.

export const profileAttributes = [
  { key: "role", labelKey: "attr_role", yamlKey: "role" },
  { key: "company", labelKey: "attr_company", yamlKey: "company" },
  { key: "education", labelKey: "attr_education", yamlKey: "alma_mater" },
];

export function yamlKeyForAttribute(key) {
  return profileAttributes.find((attribute) => attribute.key === key)?.yamlKey ?? key;
}

export function normalizeUsers(users) {
  return users.map((user) => ({
    ...user,
    score: user.score ?? user._score ?? 1,
    name: user.name ?? user.email ?? "Unnamed member",
    role: user.role ?? "Community member",
    company: user.company ?? "",
    education: user.education ?? "",
  }));
}

export function sharedProfileAttributes(first, second) {
  return profileAttributes
    .filter(({ key }) => normalizeMatch(first[key]) && normalizeMatch(first[key]) === normalizeMatch(second[key]))
    .map(({ key }) => key);
}

function normalizeMatch(value) {
  return String(value ?? "").trim().toLowerCase();
}

// Merge an optional center user with a list of users, dedupe by id, and cap the count.
export function buildGraphUsers(users, centerUser, limit) {
  const byId = new Map();
  const normalizedCenter = centerUser ? normalizeUsers([centerUser])[0] : null;

  [normalizedCenter ? { ...normalizedCenter, isCenter: true } : null, ...normalizeUsers(users)]
    .filter(Boolean)
    .forEach((user) => {
      const id = user.id || user.email || user.name;
      if (id && !byId.has(id)) {
        byId.set(id, { ...user, id });
      }
    });

  return [...byId.values()].slice(0, limit);
}
