import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import CarSilhouette from "../components/CarSilhouette.jsx";
import { ErrorState, Loader } from "../components/States.jsx";
import { api } from "../lib/api.js";
import { formatPrice } from "../lib/format.js";
import { useFetch } from "../lib/useFetch.js";

const EMPTY = { customer_name: "", email: "", phone: "", city: "", comment: "", test_drive: true, agree: false };

function validate(f) {
  const e = {};
  if (f.customer_name.trim().length < 2) e.customer_name = "Укажите имя";
  if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = "Некорректный e-mail";
  const digits = f.phone.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) e.phone = "Некорректный телефон";
  if (!f.city.trim()) e.city = "Укажите город";
  if (!f.agree) e.agree = "Необходимо согласие";
  return e;
}

export default function OrderPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { data: cfg, error, loading } = useFetch((s) => api.configuration(code, s), [code]);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);

  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} />;

  const set = (k) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    const next = { ...form, [k]: value };
    setForm(next);
    if (touched[k]) setErrors(validate(next));
  };
  const blur = (k) => () => {
    setTouched((t) => ({ ...t, [k]: true }));
    setErrors(validate(form));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate(form);
    setErrors(errs);
    setTouched(Object.fromEntries(Object.keys(EMPTY).map((k) => [k, true])));
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    setServerError(null);
    try {
      const { agree, ...payload } = form;
      const order = await api.createOrder({ ...payload, configuration: cfg.code });
      navigate(`/c/${cfg.code}?order=${order.number}`);
    } catch (err) {
      if (err.status === 400 && err.data) {
        const mapped = Object.fromEntries(Object.entries(err.data).map(([k, v]) => [k, [].concat(v).join(" ")]));
        setErrors(mapped);
        setServerError(mapped.configuration || mapped.non_field_errors || "Проверьте поля формы");
      } else {
        setServerError(err.message || "Не удалось отправить заказ");
      }
      setSubmitting(false);
    }
  };

  const field = (k, label, props = {}) => (
    <label className={`field ${touched[k] && errors[k] ? "field--error" : ""}`}>
      <span className="field__label">{label}</span>
      <input value={form[k]} onChange={set(k)} onBlur={blur(k)} aria-invalid={!!(touched[k] && errors[k])} {...props} />
      {touched[k] && errors[k] && <span className="field__error">{errors[k]}</span>}
    </label>
  );

  return (
    <div className="container page order">
      <header className="page__head">
        <p className="eyebrow">Оформление заказа</p>
        <h1>Почти готово</h1>
        <p className="muted">Оставьте контакты — менеджер подтвердит заказ и согласует доставку.</p>
      </header>
      <div className="order__grid">
        <form className="card card--pad form" onSubmit={submit} noValidate>
          {field("customer_name", "Имя и фамилия", { autoComplete: "name", placeholder: "Иван Иванов" })}
          <div className="form__row">
            {field("email", "E-mail", { type: "email", autoComplete: "email", placeholder: "you@example.com" })}
            {field("phone", "Телефон", { type: "tel", autoComplete: "tel", placeholder: "+992 90 000 00 00" })}
          </div>
          {field("city", "Город", { autoComplete: "address-level2", placeholder: "Душанбе" })}
          <label className="field">
            <span className="field__label">Комментарий</span>
            <textarea rows={3} value={form.comment} onChange={set("comment")} placeholder="Удобное время для звонка, пожелания…" />
          </label>
          <label className="checkbox">
            <input type="checkbox" checked={form.test_drive} onChange={set("test_drive")} />
            <span>Хочу записаться на тест-драйв</span>
          </label>
          <label className={`checkbox ${touched.agree && errors.agree ? "checkbox--error" : ""}`}>
            <input type="checkbox" checked={form.agree} onChange={set("agree")} />
            <span>Согласен на обработку персональных данных</span>
          </label>
          {serverError && <p className="form-error">{serverError}</p>}
          <button className="btn btn--lg btn--block" disabled={submitting}>
            {submitting ? "Отправляем…" : `Заказать за ${formatPrice(cfg.total_price)}`}
          </button>
        </form>

        <aside className="card card--pad order__summary">
          <CarSilhouette type={cfg.car.body_type} color={cfg.color.hex} />
          <h2 className="h3">{cfg.car.name}</h2>
          <ul className="breakdown breakdown--static">
            {cfg.price.lines.map((l, i) => (
              <li key={i}>
                <span>{l.label}</span>
                <span>{Number(l.price) ? formatPrice(l.price) : "—"}</span>
              </li>
            ))}
            <li className="breakdown__total">
              <span>Итого</span>
              <span>{formatPrice(cfg.total_price)}</span>
            </li>
          </ul>
          <Link className="link link--small" to={`/c/${cfg.code}`}>
            Карточка конфигурации {cfg.code}
          </Link>
        </aside>
      </div>
    </div>
  );
}
