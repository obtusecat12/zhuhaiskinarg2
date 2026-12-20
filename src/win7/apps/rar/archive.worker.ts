import { unzipSync, zipSync } from "fflate";
import { createExtractorFromData } from "node-unrar-js/esm/index.esm";
import binary from "node-unrar-js/esm/js/unrar.wasm?url";
export interface Entry {
  name: string;
  data: Uint8Array;
  crc?: string;
  packed?: number;
  modified?: string;
}
const MAX = 48 * 1024 * 1024;
function crc(data: Uint8Array) {
  let value = -1;
  for (const byte of data) {
    value ^= byte;
    for (let bit = 0; bit < 8; bit++)
      value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  }
  return (value ^ -1) >>> 0;
}
async function run({ file, entries, level, password }) {
  if (!file) {
    const obj = Object.create(null);
    for (const row of entries) obj[row.name] = row.data;
    return zipSync(obj, { level });
  }
  const data = await file.arrayBuffer();
  const rows: Entry[] = [];
  let count = 0,
    size = 0;
  function check(n: number) {
    size += n;
    if (++count > 800 || !Number.isSafeInteger(size) || size > MAX)
      throw Error("解压限制为 800 个文件、48 MB。");
  }
  if (new Uint8Array(data)[0] === 82) {
    const rar = await createExtractorFromData({
      data,
      password,
      wasmBinary: await (await fetch(binary)).arrayBuffer(),
    });
    for (const h of rar.getFileList().fileHeaders) check(h.unpSize);
    for (const f of rar.extract().files)
      if (f.extraction)
        rows.push({
          name: f.fileHeader.name,
          data: f.extraction,
          packed: f.fileHeader.packSize,
          modified: f.fileHeader.time?.slice(0, 16).replaceAll("-", "/"),
        });
  } else {
    const headers = new Map<string, number>();
    const obj = unzipSync(new Uint8Array(data), {
      filter(h) {
        check(h.originalSize);
        headers.set(h.name, h.size);
        return !h.name.endsWith("/");
      },
    });
    // Match ZIP central directory CRCs, including archives using data descriptors.
    const view = new DataView(data);
    let end = data.byteLength - 22;
    while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
    if (end < 0) throw Error("压缩文件已损坏");
    let offset = view.getUint32(end + 16, true);
    const dates = new Map<string, string>();
    const checks = new Map<string, number>();
    for (let i = 0; i < count; i++) {
      if (view.getUint32(offset, true) !== 0x02014b50)
        throw Error("不支持此压缩格式");
      const len = view.getUint16(offset + 28, true);
      const name = new TextDecoder().decode(
        new Uint8Array(data, offset + 46, len),
      );
      const date = view.getUint16(offset + 14, true),
        time = view.getUint16(offset + 12, true);
      const pair = (v: number) => String(v).padStart(2, "0");
      if (date)
        dates.set(
          name,
          [1980 + (date >> 9), pair((date >> 5) & 15), pair(date & 31)].join(
            "/",
          ) +
            " " +
            pair(time >> 11) +
            ":" +
            pair((time >> 5) & 63),
        );
      checks.set(name, view.getUint32(offset + 16, true));
      offset +=
        46 +
        len +
        view.getUint16(offset + 30, true) +
        view.getUint16(offset + 32, true);
    }
    for (const [name, bytes] of Object.entries(obj)) {
      const n = crc(bytes);
      if (checks.get(name) !== n)
        throw Error("CRC 校验失败或文件名编码不受支持");
      rows.push({
        name,
        data: bytes,
        packed: headers.get(name),
        modified: dates.get(name),
        crc: n.toString(16).padStart(8, "0").toUpperCase(),
      });
    }
  }
  for (const r of rows)
    r.crc ??= crc(r.data).toString(16).padStart(8, "0").toUpperCase();
  return rows;
}
self.onmessage = async (e) => {
  try {
    self.postMessage({ result: await run(e.data) });
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};
