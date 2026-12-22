/* Верх внутренних страниц: то же небо и та же линия травы, что на главной. */
import type { ReactNode } from "react";
import { Grass, Landscape } from "./home/Landscape";

interface Props {
  title: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
  /** Что стоит на траве справа */
  aside?: ReactNode;
}

export function PageTop({ title, lead, children, aside }: Props) {
  return (
    <section className="top">
      <Landscape />
      <div className="wrap top__in">
        <div className="top__text">
          <h1>{title}</h1>
          {lead && <p className="top__lead">{lead}</p>}
          {children}
        </div>
        {aside && <div className="top__aside">{aside}</div>}
      </div>
      <div className="top__ground">
        <Grass id="grass-top" />
      </div>
    </section>
  );
}
