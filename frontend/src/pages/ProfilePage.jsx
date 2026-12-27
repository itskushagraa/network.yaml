import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client.js";
import ForceGraph2D from "../components/graph/ForceGraph2D.jsx";
import Avatar from "../components/profile/Avatar.jsx";
import ConfigYamlCard from "../components/profile/ConfigYamlCard.jsx";
import { formatDate } from "../lib/format.js";
import { getStoredUserEmail, getStoredUserId } from "../lib/session.js";
import { t } from "../lib/strings.js";

export default function ProfilePage() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [eventsById, setEventsById] = useState({});
  const [status, setStatus] = useState("");
  const [verdict, setVerdict] = useState(null);
  const [verdictLoading, setVerdictLoading] = useState(false);
  const [viewerUser, setViewerUser] = useState(null);
  const [profileRelatedUsers, setProfileRelatedUsers] = useState([]);

  const storedUserId = getStoredUserId();
  const storedEmail = getStoredUserEmail();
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
              <h1>{user.name ?? "network.yaml member"}</h1>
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
