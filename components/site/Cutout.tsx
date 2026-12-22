/* Товар без фона (scripts/cutout-products.mjs). Размер задаёт CSS по высоте. */
import cutouts from "../../utils/cutouts.json";

export type CutoutName = keyof typeof cutouts.ratio;

export const cutoutRatio = (name: CutoutName) => cutouts.ratio[name];
export const cutoutUrl = (name: CutoutName, h: number, ext = "webp") => `/images/cutouts/${name}-${h}.${ext}`;

interface Props {
  name: CutoutName;
  alt: string;
  /** Высота на экране, px — для выбора файла нужной плотности */
  height: number;
  /** То же для телефона (до 860px), если там картинка мельче */
  phone?: number;
  eager?: boolean;
  className?: string;
}

export function Cutout({ name, alt, height, phone, eager, className }: Props) {
  const { heights } = cutouts;
  const pick = (h: number) => heights.find((x) => x >= h) ?? heights[heights.length - 1];
  const set = (ext: string, h = height) => {
    const one = pick(h);
    const two = pick(h * 1.8);
    return one === two ? cutoutUrl(name, one, ext) : `${cutoutUrl(name, one, ext)} 1x, ${cutoutUrl(name, two, ext)} 2x`;
  };
  return (
    <picture className={className}>
      {phone && <source media="(max-width: 860px)" type="image/avif" srcSet={set("avif", phone)} />}
      <source type="image/avif" srcSet={set("avif")} />
      <img
        src={cutoutUrl(name, pick(height))}
        srcSet={set("webp")}
        alt={alt}
        width={Math.round(height * cutoutRatio(name))}
        height={height}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
      />
    </picture>
  );
}
