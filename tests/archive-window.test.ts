import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fitWindow, windowLayer } from "../src/win7/workArea";
import { pages } from "../src/win7/apps/search";
import { sites, files } from "../src/win7/apps/archive2016.json";
import type { WinWindow } from "../src/win7/types";

test("work area clips every edge after rotation and moving", () => {
  for (const [width, height] of [
    [812, 335],
    [375, 772],
    [667, 280],
    [568, 280],
    [1366, 728],
  ]) {
    for (const x of [-600, 0, 75, 1000])
      for (const y of [-90, 20, 600]) {
        const w = fitWindow({ x, y, width: 788, height: 311 }, width, height);
        assert(
          w.x >= 0 &&
            w.y >= 0 &&
            w.x + w.width <= width &&
            w.y + w.height <= height,
        );
        assert.deepEqual(fitWindow(w, width, height), w);
      }
  }
});
test("pinned windows stay above new windows and below shell controls", () => {
  const all = [
    { zIndex: 5, alwaysOnTop: true },
    { zIndex: 23000 },
    { zIndex: 26000 },
    { zIndex: 25000, alwaysOnTop: true },
  ] as WinWindow[];
  const [p, old, recent, top] = all.map((w) => windowLayer(w, all));
  assert(old < recent && recent < p && p < top && top < 8000);
});
test("2016 Wayback provenance and unique local image contents", () => {
  const checksum = (url: string) =>
    createHash("sha256")
      .update(readFileSync("public" + url))
      .digest("hex");
  for (const p of pages) assert(Object.hasOwn(sites, p.domain));
  for (const item of [...Object.values(sites), ...Object.values(files)])
    assert.match(
      item.url,
      /^https:\/\/web\.archive\.org\/web\/2016\d{10}(?:id|im)_\//,
    );
  for (const item of Object.values(files))
    assert.equal(checksum(item.src), item.sha256);
  const art = Object.values(files).map((item) => item.sha256);
  assert.equal(new Set(art).size, art.length);
  assert.equal(new Set(pages.map((p) => checksum(p.src))).size, pages.length);
});
