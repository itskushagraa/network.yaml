import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import Field from "../components/Field.jsx";
import ThreeForceGraph3D from "../components/graph/ThreeForceGraph3D.jsx";
import { t } from "../lib/strings.js";

const LIVE_WALL_REFRESH_MS = 3500;

export default function NewEventPage() {
  const [status, setStatus] = useState("");
  const [event, setEvent] = useState(null);
  const [qrCode, setQrCode] = useState("");
  const [users, setUsers] = useState([]);
  const usersSignatureRef = useRef("");
  const [form, setForm] = useState({
    name: "",
    description: "",
    location: "",
    date: "",
    organizer_email: "",
  });

  // Once the QR is up, poll attendees so the live wall grows as people check in.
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
        // Keep showing the last graph if the backend is temporarily unavailable.
      }
    }

    refreshUsers();
    const intervalId = window.setInterval(refreshUsers, LIVE_WALL_REFRESH_MS);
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
        color: { dark: "#18181b", light: "#ffffff" },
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
        <ThreeForceGraph3D users={users} variant="fullscreen" />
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
