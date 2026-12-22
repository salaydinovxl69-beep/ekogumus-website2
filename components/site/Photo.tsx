/* Фотография из public/images/optimized. Имя и ширины — utils/optimized-images.json,
   там же записан исходник; размеры в пикселях нужны, чтобы место было готово заранее. */
import manifest from "../../utils/optimized-images.json";

const SIZE: Record<string, [number, number]> = {
  Founder: [480, 658],
  EkoGum: [480, 282],
};

interface Props {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  eager?: boolean;
  size?: [number, number];
}

export function Photo({ src, alt, sizes, className, eager, size }: Props) {
  const entry = (manifest as Record<string, { widths: number[] }>)[src];
  const set = (ext: string) => entry.widths.map((w) => `/images/optimized/${src}-${w}.${ext} ${w}w`).join(", ");
  const [width, height] = size ?? SIZE[src] ?? [4, 3];
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <img
        src={`/images/optimized/${src}-${entry.widths[0]}.webp`}
        srcSet={set("webp")}
        sizes={sizes}
        alt={alt}
        width={width}
        height={height}
        loading={eager ? "eager" : "lazy"}
        {...(eager ? { fetchpriority: "high" } : null)}
        decoding="async"
      />
    </picture>
  );
}
