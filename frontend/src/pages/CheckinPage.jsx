import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api/client.js";
import Field from "../components/Field.jsx";
import { storeCurrentUser } from "../lib/session.js";
import { t } from "../lib/strings.js";

export default function CheckinPage() {
  const { eventId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const initialEmail = params.get("email") ?? "";
  const [email, setEmail] = useState(initialEmail);
  const [verification, setVerification] = useState(null);
  const [status, setStatus] = useState(initialEmail ? t("ci_checking") : "");

  // New attendees go to signup; known ones get the confirm button.
  const handleVerification = useCallback((result, checkedEmail) => {
    if (!result.exists) {
      navigate(`/signup?event_id=${eventId}&email=${encodeURIComponent(checkedEmail)}`);
      return;
    }
    setVerification(result);
    setStatus(t("ci_found"));
  }, [eventId, navigate]);

  // Arriving from signup with ?email= checks that email straight away.
  useEffect(() => {
    if (!initialEmail) {
      return;
    }
    let ignore = false;
    api.verifyEmail(initialEmail, eventId)
      .then((result) => { if (!ignore) handleVerification(result, initialEmail); })
      .catch((error) => { if (!ignore) setStatus(error.message); });
    return () => {
      ignore = true;
    };
  }, [eventId, handleVerification, initialEmail]);

  async function verify(event) {
    event.preventDefault();
    setStatus(t("ci_checking"));
    try {
      handleVerification(await api.verifyEmail(email, eventId), email);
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
