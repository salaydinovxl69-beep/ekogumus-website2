/* Куст томата. Рост — одно число --g (0…1): от него в CSS считаются длина
   стебля, размер листьев, цветы и спелость плодов. Без JS куст просто стоит. */
import type { CSSProperties } from "react";
import { leaflet } from "../../../lib/soil/plant";

const BIG = leaflet(46, 15);
const MID = leaflet(36, 12);
const LOW = leaflet(26, 9, 3);

/** Сложный лист томата: черешок, три пары листочков и верхушечный. Растёт вправо от (0,0). */
function LeafSymbol() {
  const pairs: [number, number, string][] = [
    [30, -4, LOW],
    [54, -9, MID],
    [80, -12, BIG],
  ];
  return (
    <symbol id="tl" overflow="visible">
      <path d="M0 0Q46 -10 100 -12" className="tl-rib" />
      {pairs.map(([x, y, d]) => (
        <g key={x}>
          <path d={d} transform={`translate(${x} ${y}) rotate(-58)`} className="tl-a" />
          <path d={d} transform={`translate(${x} ${y}) rotate(52)`} className="tl-b" />
        </g>
      ))}
      <path d={BIG} transform="translate(98 -12) rotate(-4) scale(1.12)" className="tl-a" />
      <path d="M98 -12L140 -14M82 -12L98 -38M82 -12L102 12M55 -8L68 -30M55 -8L73 8" className="tl-vein" />
    </symbol>
  );
}

/* Листья: точка на стебле, поворот, размер, момент роста, сторона */
const LEAVES: [number, number, number, number, number][] = [
  // x, y, угол, масштаб, когда вырастает
  [158, 420, 8, 0.62, 0.02],
  [161, 408, 172, 0.66, 0.06],
  [156, 366, -8, 0.98, 0.14],
  [159, 340, 186, 1.02, 0.2],
  [166, 296, -22, 1.08, 0.28],
  [164, 262, 200, 1.04, 0.36],
  [158, 220, -30, 0.98, 0.45],
  [160, 186, 212, 0.9, 0.54],
  [168, 148, -44, 0.8, 0.64],
  [168, 118, 226, 0.68, 0.74],
  [164, 84, -72, 0.56, 0.84],
];

/* Кисти с плодами: точка крепления, сторона, момент появления */
const TRUSSES: [number, number, 1 | -1, number][] = [
  [160, 318, 1, 0.52],
  [162, 242, -1, 0.6],
  [163, 168, 1, 0.7],
];
const FRUITS: [number, number, number][] = [
  [30, 20, 15],
  [52, 34, 13.5],
  [66, 54, 11.5],
];

export function TomatoSymbols() {
  return (
    <>
      <LeafSymbol />
      <symbol id="tf" overflow="visible">
        <circle r="10" className="tf-body" />
        <path d="M-5.500 -4.500Q-2 -8 2.500 -7" className="tf-shine" />
        <path d="M0 -9L-6 -12M0 -9L6 -11M0 -9L-2 -4M0 -9L4 -5M0 -9L0 -14" className="tf-cup" />
      </symbol>
    </>
  );
}

export function TomatoPlant() {
  return (
    <g className="plant">
      <path className="plant__stem" pathLength={1} d="M160 462C154 420 154 384 160 340S172 280 162 240S150 200 164 160S170 100 164 62" />
      {LEAVES.map(([x, y, a, s, at], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${a}) scale(${s} ${Math.cos((a * Math.PI) / 180) < 0 ? -s : s})`}>
          <use href="#tl" className="plant__leaf" style={{ "--at": at } as CSSProperties} />
        </g>
      ))}
      {TRUSSES.map(([x, y, side, at], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${side} 1)`}>
          <g className="plant__truss" style={{ "--at": at } as CSSProperties}>
            <path d="M0 0C24 -8 52 6 66 44" className="plant__arm" />
            {FRUITS.map(([fx, fy, r]) => (
              <use key={fx} href="#tf" transform={`translate(${fx} ${fy}) scale(${(r / 10) * side} ${r / 10})`} />
            ))}
          </g>
        </g>
      ))}
    </g>
  );
}
