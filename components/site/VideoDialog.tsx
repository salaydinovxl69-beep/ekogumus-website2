/* Видео с производства. Плеер YouTube грузится только после нажатия на кадр. */
import { useEffect, useState } from "react";
import { useLanguage } from "../../contexts/LanguageContext";
import { YOUTUBE_URL } from "../../utils/contacts";
import { Icon } from "../eko/Icon";
import { Dialog } from "./Dialog";

const VIDEOS = ["AE9L71IuN7A", "eydxM_NjnLQ"];

function Video({ id, title }: { id: string; title: string }) {
  const [on, setOn] = useState(false);
  if (on)
    return (
      <iframe
        className="video"
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
        title={title}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
    );
  return (
    <button type="button" className="video" onClick={() => setOn(true)} aria-label={title}>
      <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" width={480} height={360} />
      <span className="video__play">
        <Icon name="play" size={28} />
      </span>
    </button>
  );
}

export function VideoDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useLanguage();
  const y = t.products.youtubeSection;
  const title = t.site.products.videos;
  // содержимое появляется при первом открытии; при закрытии плеер останавливается
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (open) setShown(true);
    else {
      const id = setTimeout(() => setShown(false), 350);
      return () => clearTimeout(id);
    }
  }, [open]);
  return (
    <Dialog open={open} onClose={onClose} label={title} className="dialog--wide">
      <h2 className="dialog__title">{title}</h2>
      {shown && (
        <div className="videos">
          {VIDEOS.map((id, i) => (
            <Video key={id} id={id} title={`${title}, ${i + 1}`} />
          ))}
        </div>
      )}
      <p className="dialog__foot">
        <a className="link" href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer">
          {y.button}
        </a>
      </p>
    </Dialog>
  );
}
