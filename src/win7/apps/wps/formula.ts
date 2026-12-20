import { address, type Cells } from "./formats";
export function calculate(
  cells: Cells,
  id: string,
  path: string[] = [],
  cache = new Map<string, string>(),
): string {
  if (cache.has(id)) return cache.get(id);
  const result = compute(cells, id, path, cache);
  cache.set(id, result);
  return result;
}
function compute(
  cells: Cells,
  id: string,
  path: string[],
  cache: Map<string, string>,
): string {
  const v = cells[id] || "";
  if (!v.startsWith("=")) return v;
  if (path.includes(id) || path.length > 25) return "#REF!";
  const get = (key: string) =>
    Number(calculate(cells, key, [...path, id], cache));
  const expression = v.toUpperCase();
  const binary = expression.match(/^=([A-Z]\d+)([+*/-])([A-Z]\d+)$/);
  if (binary) {
    const a = get(binary[1]),
      b = get(binary[3]);
    if (!Number.isFinite(a + b)) return "#VALUE!";
    return binary[2] === "+"
      ? String(a + b)
      : binary[2] === "-"
        ? String(a - b)
        : binary[2] === "*"
          ? String(a * b)
          : b
            ? String(a / b)
            : "#DIV/0!";
  }
  const range = expression.match(
    /^=(SUM|AVERAGE|MAX|MIN)\(([A-Z])(\d{1,3}):([A-Z])(\d{1,3})\)$/,
  );
  if (!range) return "#NAME?";
  const [, op, c1, r1, c2, r2] = range;
  if (+r1 < 1 || +r2 > 100 || +r2 < +r1 || c2 < c1) return "#REF!";
  const numbers: number[] = [];
  for (let r = +r1; r <= +r2; r++)
    for (let c = c1.charCodeAt(0); c <= c2.charCodeAt(0); c++) {
      const key = address(c - 65, r);
      if (!cells[key]) continue;
      const x = get(key);
      if (Number.isFinite(x)) numbers.push(x);
      else if (cells[key].startsWith("=")) return "#REF!";
    }
  const sum = numbers.reduce((a, b) => a + b, 0);
  return op === "SUM"
    ? String(sum)
    : !numbers.length
      ? "#DIV/0!"
      : op === "AVERAGE"
        ? String(sum / numbers.length)
        : String(op === "MAX" ? Math.max(...numbers) : Math.min(...numbers));
}
