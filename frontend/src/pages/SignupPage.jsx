import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api/client.js";
import Field from "../components/Field.jsx";
import { storeCurrentUser } from "../lib/session.js";
import { t } from "../lib/strings.js";

export default function SignupPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const eventId = params.get("event_id");
  const [status, setStatus] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: params.get("email") ?? "",
    role: "",
    company: "",
    education: "",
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
      if (eventId) {
        navigate(`/checkin/${eventId}?email=${encodeURIComponent(user.email ?? "")}`);
        return;
      }
      storeCurrentUser(user);
      navigate("/network");
    } catch (error) {
      setStatus(error.status === 409 ? t("su_conflict") : error.message);
    }
  }

  return (
    <main className="form-page page-enter">
      <section className="form-card signup-card">
        <button
          className="form-back"
          type="button"
          onClick={() => navigate(eventId ? `/checkin/${eventId}` : "/")}
        >
          {t("su_back")}
        </button>
        <p className="eyebrow">{t("su_eyebrow")}</p>
        <h1>{t("su_h1")}</h1>
        <form onSubmit={submit}>
          <Field label={t("su_f_name")} name="name" onChange={updateField} placeholder={t("su_f_name_ph")} required value={form.name} />
          <Field label={t("su_f_email")} name="email" onChange={updateField} placeholder={t("su_f_email_ph")} required type="email" value={form.email} />
          <Field label={t("su_f_role")} name="role" onChange={updateField} placeholder={t("su_f_role_ph")} required value={form.role} />
          <Field label={t("su_f_company")} name="company" onChange={updateField} placeholder={t("su_f_company_ph")} required value={form.company} />
          <Field label={t("su_f_education")} name="education" onChange={updateField} placeholder={t("su_f_education_ph")} required value={form.education} />
          <button className="primary-cta" type="submit">{t("su_cta")}</button>
          {status && <p className="form-status">{status}</p>}
        </form>
      </section>
    </main>
  );
}
