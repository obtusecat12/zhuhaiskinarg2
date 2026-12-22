import React, { useState } from "react";
import { sites, files } from "./archive2016.json";
import { Page, pages } from "./search";

const logos: Record<number, number> = {
  1: 26,
  3: 83,
  6: 119,
  9: 9,
  11: 39,
  12: 154,
  13: 145,
  21: 44,
  24: 91,
  30: 49,
};
const banners: Record<number, number> = {
  3: 84,
  11: 28,
  12: 160,
  13: 146,
  15: 109,
  28: 196,
};
const sidebars: Record<number, number[]> = {
  1: [22],
  2: [70, 71],
  5: [0, 1, 2, 3, 4],
  6: [115, 116, 118],
  7: [163, 164, 165, 166],
  10: [180, 185, 186, 192, 193],
  15: [108],
  16: [120, 121, 122, 123],
  17: [5],
  18: [139, 140, 142, 144],
  19: [174],
  20: [113, 114],
  21: [45],
  23: [67],
  25: [46],
  26: [111, 112],
  27: [47],
  28: [197, 202, 203, 204],
  31: [51, 55, 59],
  32: [72, 73],
  36: [43],
};
export const art = (n: number) => files[String(n) as keyof typeof files].src;
export const logo = (id: number) => logos[id] && art(logos[id]);
export const banner = (id: number) => banners[id] && art(banners[id]);
export const snapshot = (page: Page) =>
  sites[page.domain as keyof typeof sites];
export function Highlights({
  page,
  search,
}: {
  page: Page;
  search: (t: string) => void;
}) {
  const data = snapshot(page);
  const pics = sidebars[+page.id] || [];
  const items = data.stories.length > 2 ? data.stories : data.nav;
  const start = +page.id > 24 ? 5 : 0;
  return (
    <section className="w-highlights">
      <h3>{[7, 28].includes(+page.id) ? "人气食谱" : "本站推荐"}</h3>
      {pics.length > 0 && (
        <div className="w-tiles">
          {pics.map((n) => (
            <img
              key={n}
              src={art(n)}
              alt={data.title}
              onClick={(e) => e.currentTarget.classList.toggle("expanded")}
            />
          ))}
        </div>
      )}
      {items.slice(start, start + 6).map((t) => (
        <a key={t} onClick={() => search(t)}>
          {t}
        </a>
      ))}
    </section>
  );
}

const placed = new Set([
  87,
  88,
  89,
  90,
  92,
  94,
  ...Object.values(logos),
  ...Object.values(banners),
  ...Object.values(sidebars).flat(),
  74,
  80,
  175,
  107,
  10,
  68,
  138,
  75,
  77,
  104,
  129,
  127,
  128,
  125,
  50,
  56,
  60,
  63,
  53,
  61,
  65,
  64,
  130,
  133,
  135,
  136,
]);

// Only plain text and local images enter the DOM. Archived forms, scripts and remote URLs are inert.
export function ArchivePage({
  page,
  search,
  back,
}: {
  page: Page;
  search: (t: string) => void;
  back: () => void;
}) {
  const data = snapshot(page);
  const [large, view] = useState(0);
  const date = data.url.split("/web/")[1].slice(0, 8);
  // Give each photograph a single placement. Other pages on this host retain
  // their own links without repeating the domain's archive gallery.
  const items =
    pages.find((p) => p.domain === page.domain)?.id === page.id
      ? data.art.filter((n) => !placed.has(n))
      : [];
  const link = (t: string) => (
    <a key={t} onClick={() => search(t)} title={"站内搜索 · " + t}>
      {t}
    </a>
  );
  return (
    <section className="w-source">
      <div>
        <a onClick={back}>‹ 返回网页</a>　 Internet Archive　{date.slice(0, 4)}-
        {date.slice(4, 6)}-{date.slice(6)}　网页摘录
      </div>
      <h2>{data.title}</h2>
      <nav>{data.nav.map(link)}</nav>
      <section>
        <div>
          {items.map((n) => (
            <img
              key={n}
              onClick={() => view(large === n ? 0 : n)}
              className={large === n ? "expanded" : ""}
              src={art(n)}
              alt={page.domain}
            />
          ))}
        </div>
        <article>{data.stories.map(link)}</article>
      </section>
      <small>{data.url}</small>
    </section>
  );
}
