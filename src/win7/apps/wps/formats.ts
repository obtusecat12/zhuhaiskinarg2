import { readParagraphs } from "./word";
import JSZip from "jszip";
export const extensions = ["docx", "xlsx", "pptx"];
export type Slide = { title: string; body: string; color: string };
export type Cells = Record<string, string>;
export type Book = {
  fragment?: DocumentFragment;
  text: string;
  cells: Cells;
  slides: Slide[];
};
export const blankSlide = (): Slide => ({
  title: "",
  body: "",
  color: "#ffffff",
});
export const empty = (): Book => ({
  text: "",
  cells: {},
  slides: [blankSlide()],
});
const esc = (s: string) =>
  s
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const children = (node: Document | Element, tag: string) =>
  Array.from(node.getElementsByTagNameNS("*", tag));
const text = (node: Element, tag = "t") =>
  children(node, tag)
    .map((n) => n.textContent)
    .join("");
export const address = (col: number, row: number) =>
  String.fromCharCode(65 + col) + row;
const inGrid = /^[A-Z]([1-9]|[1-9][0-9]|100)$/;
async function xml(zip: JSZip, path: string) {
  const data = await zip.file(path)?.async("string");
  if (!data || data.length > 5e6 || data.includes("<!DOCTYPE"))
    throw Error("文件内容不支持");
  const doc = new DOMParser().parseFromString(data, "application/xml");
  if (doc.querySelector("parsererror")) throw Error("文档格式错误");
  return doc;
}
export async function read(file: File, mode: number) {
  if (file.size > 12 * 1024 * 1024) throw Error("文件超过 12 MB");
  const b = empty();
  if (mode === 0 && /\.txt$/i.test(file.name)) {
    b.text = await file.text();
    return b;
  }
  const z = await JSZip.loadAsync(file);
  if (mode === 0) {
    const source = await xml(z, "word/document.xml");
    b.fragment = readParagraphs(source);
    b.text = children(source, "p")
      .map((p) => text(p))
      .join("\n");
  } else if (mode === 1) {
    const strings = z.file("xl/sharedStrings.xml")
      ? children(await xml(z, "xl/sharedStrings.xml"), "si").map((s) => text(s))
      : [];
    for (const c of children(await xml(z, "xl/worksheets/sheet1.xml"), "c")) {
      const id = c.getAttribute("r") || "";
      if (!inGrid.test(id)) continue;
      const v = text(c, "v"),
        type = c.getAttribute("t"),
        formula = text(c, "f");
      b.cells[id] = formula
        ? "=" + formula
        : type === "s"
          ? strings[+v] || ""
          : type === "inlineStr"
            ? text(c)
            : v;
    }
  } else {
    const names = Object.keys(z.files)
      .filter((p) => /^ppt\/slides\/slide\d+\.xml$/.test(p))
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    if (!names.length || names.length > 100)
      throw Error("支持 1 至 100 张幻灯片");
    b.slides = [];
    for (const path of names) {
      const doc = await xml(z, path);
      const [title, ...body] = children(doc, "sp").map((s) =>
        children(s, "p")
          .map((p) =>
            Array.from(p.querySelectorAll("*"))
              .map((el) =>
                el.localName === "t"
                  ? el.textContent
                  : el.localName === "br"
                    ? "\n"
                    : "",
              )
              .join(""),
          )
          .join("\n"),
      );
      const bg = children(doc, "bg")[0];
      const color = bg && children(bg, "srgbClr")[0]?.getAttribute("val");
      b.slides.push({
        title: title || "",
        body: body.join("\n"),
        color: /^[a-f\d]{6}$/i.test(color || "") ? "#" + color : "#ffffff",
      });
    }
  }
  return b;
}
function worksheet(cells: Cells) {
  let data = "";
  for (let r = 1; r <= 100; r++) {
    let cols = "";
    for (let c = 0; c < 26; c++) {
      const id = address(c, r),
        v = cells[id];
      if (!v) continue;
      const tag = '<c r="' + id + '"';
      if (
        /^=(SUM|AVERAGE|MAX|MIN)\([A-Z]\d{1,3}:[A-Z]\d{1,3}\)$/i.test(v) ||
        /^=[A-Z]\d{1,3}[+*/-][A-Z]\d{1,3}$/i.test(v)
      )
        cols += tag + "><f>" + esc(v.slice(1)) + "</f></c>";
      else if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(v))
        cols += tag + "><v>" + v + "</v></c>";
      else
        cols +=
          tag +
          ' t="inlineStr"><is><t xml:space="preserve">' +
          esc(v) +
          "</t></is></c>";
    }
    if (cols) data += '<row r="' + r + '">' + cols + "</row>";
  }
  return data;
}
async function putSlides(z: JSZip, slides: Slide[]) {
  const get = (path: string) => z.file(path).async("string");
  const sample = await get("ppt/slides/slide1.xml");
  const rel = await get("ppt/slides/_rels/slide1.xml.rels");
  let ids = "",
    links = "",
    types = "";
  slides.forEach(({ title, body, color }, i) => {
    const n = i + 1,
      id = "rId" + (7 + i);
    ids += '<p:sldId id="' + (256 + i) + '" r:id="' + id + '"/>';
    if (i) {
      links +=
        '<Relationship Id="' +
        id +
        '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide' +
        n +
        '.xml"/>';
      types +=
        '<Override PartName="/ppt/slides/slide' +
        n +
        '.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>';
    }
    const content = sample
      .replace(
        "<p:cSld>",
        '<p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="' +
          color.slice(1) +
          '"/></a:solidFill></p:bgPr></p:bg>',
      )
      .replace(
        /<a:t>(TITLE|BODY)<\/a:t>/g,
        (_, t) =>
          "<a:t>" +
          esc(t === "TITLE" ? title : body).replaceAll(
            "\n",
            "</a:t></a:r><a:br/><a:r><a:t>",
          ) +
          "</a:t>",
      );
    z.file("ppt/slides/slide" + n + ".xml", content);
    z.file("ppt/slides/_rels/slide" + n + ".xml.rels", rel);
  });
  const p = "ppt/presentation.xml",
    r = "ppt/_rels/presentation.xml.rels",
    t = "[Content_Types].xml";
  z.file(
    p,
    (await get(p)).replace(
      /<p:sldIdLst>.*?<\/p:sldIdLst>/,
      "<p:sldIdLst>" + ids + "</p:sldIdLst>",
    ),
  );
  z.file(
    r,
    (await get(r)).replace("</Relationships>", links + "</Relationships>"),
  );
  z.file(t, (await get(t)).replace("</Types>", types + "</Types>"));
}
export async function save(
  book: Book,
  mode: number,
  filename: string,
  richText?: string,
) {
  const extension = extensions[mode];
  const z = await JSZip.loadAsync(
    await (await fetch("/office/blank." + extension)).arrayBuffer(),
  );
  if (mode === 0) {
    const path = "word/document.xml";
    const paras = book.text
      .split("\n")
      .map(
        (s) =>
          '<w:p><w:r><w:t xml:space="preserve">' +
          esc(s) +
          "</w:t></w:r></w:p>",
      )
      .join("");
    z.file(
      path,
      (await z.file(path).async("string")).replace(
        /<w:p>.*?<\/w:p>/,
        () => richText || paras,
      ),
    );
  } else if (mode === 1) {
    const path = "xl/worksheets/sheet1.xml";
    z.file(
      path,
      (await z.file(path).async("string"))
        .replace("A1:A1", "A1:Z100")
        .replace(
          "<sheetData></sheetData>",
          () => "<sheetData>" + worksheet(book.cells) + "</sheetData>",
        ),
    );
  } else await putSlides(z, book.slides);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    await z.generateAsync({ type: "blob", compression: "DEFLATE" }),
  );
  a.download =
    filename.replace(/\.(docx|pptx|xlsx|txt)$/i, "") + "." + extension;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
