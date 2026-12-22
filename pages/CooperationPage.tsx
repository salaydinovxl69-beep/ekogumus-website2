/* Сотрудничество. Форма не хранит данные на сайте: она собирает текст заявки и
   открывает его в Telegram отдела продаж. */
import { useRef, useState, type FormEvent } from "react";
import { Cutout } from "../components/site/Cutout";
import { PageTop } from "../components/site/PageTop";
import { Icon } from "../components/eko/Icon";
import { useLanguage } from "../contexts/LanguageContext";
import { EMAIL, PHONE, PHONE_RAW, telegramText } from "../utils/contacts";

type Field = "name" | "company" | "phone" | "message";
const EMPTY: Record<Field, string> = { name: "", company: "", phone: "", message: "" };

export function CooperationPage() {
  const { t } = useLanguage();
  const C = t.cooperation;
  const f = C.form.fields;
  const s = t.site.form;
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [sent, setSent] = useState("");
  const box = useRef<HTMLFormElement>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const bad: typeof errors = {};
    if (form.name.trim().length < 2) bad.name = f.name.minLength;
    if (form.phone.replace(/\D/g, "").length < 7) bad.phone = f.phone.invalid;
    if (form.message.trim().length < 10) bad.message = f.message.minLength;
    setErrors(bad);
    const first = Object.keys(bad)[0];
    if (first) {
      box.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    const lines = [
      s.greeting,
      `${f.name.label}: ${form.name.trim()}`,
      form.company.trim() && `${f.company.label}: ${form.company.trim()}`,
      `${f.phone.label}: ${form.phone.trim()}`,
      `${f.message.label}: ${form.message.trim()}`,
    ].filter(Boolean);
    const url = telegramText(lines.join("\n"));
    window.open(url, "_blank", "noopener");
    setSent(url);
  };

  const field = (name: Field, required: boolean, extra: Record<string, string> = {}) => {
    const conf = f[name];
    const props = {
      name,
      id: `f-${name}`,
      value: form[name],
      placeholder: conf.placeholder,
      required,
      "aria-invalid": !!errors[name] || undefined,
      "aria-describedby": errors[name] ? `e-${name}` : undefined,
      onChange: (e: { target: { value: string } }) => setForm((v) => ({ ...v, [name]: e.target.value })),
      ...extra,
    };
    return (
      <p className="field">
        <label htmlFor={`f-${name}`}>{conf.label}</label>
        {name === "message" ? <textarea rows={5} {...props} /> : <input {...props} />}
        {errors[name] && (
          <span className="field__err" id={`e-${name}`}>
            {errors[name]}
          </span>
        )}
      </p>
    );
  };

  const steps = [C.process.step1, C.process.step2, C.process.step3, C.process.step4];
  const formats = [C.conditions.wholesale, C.conditions.dealer, C.conditions.export];

  return (
    <>
      <PageTop
        title={C.title}
        lead={C.subtitle}
        aside={
          <div className="stackbags" aria-hidden="true">
            <Cutout name="Eco_10" alt="" height={190} phone={148} />
            <Cutout name="Eco_20" alt="" height={240} phone={187} />
            <Cutout name="Eco_7" alt="" height={170} phone={133} />
          </div>
        }
      >
        <a className="btn btn--sun" href="#form">
          {C.form.title}
        </a>
      </PageTop>

      <section className="sec">
        <div className="wrap">
          <h2 className="sec__head">{t.eko.coop.conditionsTitle}</h2>
          <div className="formats">
            {formats.map((c) => (
              <div key={c.title}>
                <h3>{c.title}</h3>
                <ul>
                  {c.items.map((x) => (
                    <li key={x}>
                      <Icon name="check" size={20} stroke={2.4} />
                      {x}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec sec--mist">
        <div className="wrap">
          <h2 className="sec__head">{C.process.title}</h2>
          <ol className="steps steps--four">
            {steps.map((x) => (
              <li key={x.title}>
                <h3>{x.title}</h3>
                <p>{x.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="sec" id="form">
        <div className="wrap two two--form">
          <div>
            <h2>{C.form.title}</h2>
            {sent ? (
              <div className="done" role="status">
                <h3>{s.done}</h3>
                <p>{s.doneText}</p>
                <div className="btns">
                  <a className="btn btn--sun" href={sent} target="_blank" rel="noopener noreferrer">
                    <Icon name="telegram" size={20} />
                    Telegram
                  </a>
                  <a className="btn btn--line" href={`tel:${PHONE_RAW}`}>
                    <Icon name="phone" size={20} />
                    {PHONE}
                  </a>
                </div>
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    setForm(EMPTY);
                    setSent("");
                  }}
                >
                  {s.again}
                </button>
              </div>
            ) : (
              <form ref={box} className="form" onSubmit={submit} noValidate>
                {field("name", true, { autoComplete: "name" })}
                {field("company", false, { autoComplete: "organization" })}
                {field("phone", true, { autoComplete: "tel", type: "tel", inputMode: "tel" })}
                {field("message", true)}
                <button type="submit" className="btn btn--sun">
                  <Icon name="telegram" size={20} />
                  {s.send}
                </button>
                <p className="soft form__note">{s.note}</p>
              </form>
            )}
          </div>
          <div>
            <h2>{C.advantages.title}</h2>
            <dl className="specs">
              {[C.advantages.quality, C.advantages.supply, C.advantages.support, C.advantages.prices, C.advantages.delivery, C.advantages.approach].map((x) => (
                <div key={x.title}>
                  <dt>{x.title}</dt>
                  <dd>{x.description}</dd>
                </div>
              ))}
            </dl>
            <p className="para">
              <a className="link" href={`mailto:${EMAIL}`}>
                {EMAIL}
              </a>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
