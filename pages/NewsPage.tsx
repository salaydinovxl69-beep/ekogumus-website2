/* Новости: свежая — крупно, остальные списком. Полный текст открывается в окне. */
import { useState } from "react";
import { Dialog } from "../components/site/Dialog";
import { PageLink, withTransition } from "../components/site/PageLink";
import { PageTop } from "../components/site/PageTop";
import { Photo } from "../components/site/Photo";
import { useLanguage } from "../contexts/LanguageContext";
import { formatDate } from "../utils/formatDate";

/* Ключ — поле image в словаре новостей */
const PHOTOS: Record<string, [string, [number, number]]> = {
  "factory production line": ["news_content_5", [480, 318]],
  "international shipping fertilizers": ["news_card_img_1", [480, 360]],
  "certificate quality standards": ["news_card_img_2", [480, 360]],
  "cotton field fertilizer": ["news_card_img_3", [480, 360]],
};

export function NewsPage() {
  const { t, language } = useLanguage();
  const n = t.news;
  const e = t.eko.news;
  const [cat, setCat] = useState("all");
  const [openId, setOpenId] = useState<number | null>(null);
  const [shownId, setShownId] = useState(1);

  const items = [...n.mockNews].sort((a, b) => b.date.localeCompare(a.date));
  const cats = ["all", ...new Set(items.map((x) => x.category))];
  const list = cat === "all" ? items : items.filter((x) => x.category === cat);
  const shown = items.find((x) => x.id === shownId)!;
  const catName = (c: string) => n.categories[c as keyof typeof n.categories];

  return (
    <>
      <PageTop title={`${e.title1} ${e.title2}`} lead={e.subtitle} />
      <section className="sec">
        <div className="wrap">
          <div className="filter" role="group" aria-label={n.title}>
            {cats.map((c) => (
              <button key={c} type="button" aria-pressed={c === cat} onClick={() => withTransition(() => setCat(c))}>
                {catName(c)}
              </button>
            ))}
          </div>
          <ul className="news">
            {list.map((x, i) => {
              const [src, size] = PHOTOS[x.image];
              return (
                <li key={x.id} className="news__item" style={{ viewTransitionName: `news-${x.id}` }}>
                  <Photo src={src} size={size} alt="" sizes={i === 0 ? "(min-width: 860px) 640px, 92vw" : "(min-width: 860px) 300px, 36vw"} eager={i === 0} />
                  <div>
                    <p className="soft">
                      {formatDate(x.date, language)}, {catName(x.category).toLowerCase()}
                    </p>
                    <h2>
                      <button
                        type="button"
                        onClick={() => {
                          setShownId(x.id);
                          setOpenId(x.id);
                        }}
                      >
                        {x.title}
                      </button>
                    </h2>
                    <p className="news__text">{x.excerpt}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
      <Dialog open={openId !== null} onClose={() => setOpenId(null)} label={shown.title} className="dialog--wide">
        <article className="article">
          <p className="soft">{formatDate(shown.date, language)}</p>
          <h2 className="dialog__title">{shown.title}</h2>
          <Photo src={PHOTOS[shown.image][0]} size={PHOTOS[shown.image][1]} alt="" sizes="(min-width: 860px) 760px, 92vw" />
          <p>{shown.excerpt}</p>
          <p className="soft">{e.fullTextNote}</p>
          <PageLink className="btn btn--leaf btn--sm" to="/contacts" onClick={() => setOpenId(null)}>
            {e.contactUs}
          </PageLink>
        </article>
      </Dialog>
    </>
  );
}
