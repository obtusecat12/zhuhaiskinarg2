// Build allowed text nodes and styles explicitly. Never mount imported XML as HTML.
const wordNS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const get = (n: Element, tag: string) =>
  Array.from(n.getElementsByTagNameNS(wordNS, tag));
const value = (n: Element, tag: string) =>
  get(n, tag)[0]?.getAttributeNS(wordNS, "val");
export function readParagraphs(xml: Document) {
  const fragment = document.createDocumentFragment();
  for (const p of Array.from(xml.getElementsByTagNameNS(wordNS, "p"))) {
    const line = document.createElement("div");
    const align = value(p, "jc");
    if (["left", "center", "right", "justify"].includes(align))
      line.style.textAlign = align;
    for (const run of get(p, "r")) {
      const node = document.createElement("span");
      const flag = (tag: string) =>
        get(run, tag).length &&
        !["0", "false", "none"].includes(value(run, tag));
      if (flag("b")) node.style.fontWeight = "bold";
      if (flag("i")) node.style.fontStyle = "italic";
      if (flag("u")) node.style.textDecoration = "underline";
      const c = value(run, "color");
      if (/^[a-f0-9]{6}$/i.test(c)) node.style.color = "#" + c;
      const size = Number(value(run, "sz"));
      if (size >= 8 && size < 240) node.style.fontSize = size / 2 + "pt";
      const family = get(run, "rFonts")[0]?.getAttributeNS(wordNS, "eastAsia");
      if (family) node.style.fontFamily = family;
      for (const child of Array.from(run.children)) {
        if (child.localName === "t") node.append(child.textContent);
        if (child.localName === "br") node.append(document.createElement("br"));
        if (child.localName === "tab") node.append("\t");
      }
      line.append(node);
    }
    if (!line.textContent) line.append(document.createElement("br"));
    fragment.append(line);
  }
  return fragment;
}
const escapeXML = (s: string) =>
  s
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function run(node: Node) {
  const style = getComputedStyle(node.parentElement);
  const family = escapeXML(style.fontFamily.split(",")[0].replace(/['"]/g, ""));
  const color = style.color
    .match(/\d+/g)
    ?.slice(0, 3)
    .map((v) => Number(v).toString(16).padStart(2, "0"))
    .join("");
  const props = [
    Number(style.fontWeight) >= 600 ? "<w:b/>" : "",
    style.fontStyle === "italic" ? "<w:i/>" : "",
    style.textDecorationLine.includes("underline")
      ? '<w:u w:val="single"/>'
      : "",
    '<w:rFonts w:ascii="' + family + '" w:eastAsia="' + family + '"/>',
    '<w:sz w:val="' + Math.round(parseFloat(style.fontSize) * 1.5) + '"/>',
    color ? '<w:color w:val="' + color + '"/>' : "",
  ];
  return (
    "<w:r><w:rPr>" +
    props.join("") +
    '</w:rPr><w:t xml:space="preserve">' +
    escapeXML(node.textContent) +
    "</w:t></w:r>"
  );
}
export function writeParagraphs(root: HTMLElement) {
  let result = "",
    buffer = "",
    align = "";
  const flush = () => {
    if (buffer) result += "<w:p>" + align + buffer + "</w:p>";
    buffer = "";
  };
  function visit(node: Node) {
    if (node.nodeType === Node.TEXT_NODE) {
      buffer += run(node);
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    if (node.tagName === "BR") {
      buffer += "<w:r><w:br/></w:r>";
      return;
    }
    if (node instanceof HTMLTableElement) {
      flush();
      result +=
        "<w:tbl><w:tblPr><w:tblBorders>" +
        ["top", "left", "bottom", "right", "insideH", "insideV"]
          .map((s) => "<w:" + s + ' w:val="single" w:sz="4"/>')
          .join("") +
        "</w:tblBorders></w:tblPr><w:tblGrid>" +
        '<w:gridCol w:w="2850"/>'.repeat(node.rows[0]?.cells.length || 1) +
        "</w:tblGrid>";
      for (const row of Array.from(node.rows)) {
        result += "<w:tr>";
        for (const cell of Array.from(row.cells)) {
          result += "<w:tc>";
          cell.childNodes.forEach(visit);
          if (!buffer) buffer = "<w:r/>";
          flush();
          result += "</w:tc>";
        }
        result += "</w:tr>";
      }
      result += "</w:tbl>";
      return;
    }
    const block = /^(DIV|H[1-6]|P|LI)$/.test(node.tagName);
    const prev = align;
    if (block) {
      flush();
      const a = getComputedStyle(node).textAlign;
      align = ["center", "left", "right"].includes(a)
        ? '<w:pPr><w:jc w:val="' + a + '"/></w:pPr>'
        : "";
      if (node.tagName === "LI")
        buffer =
          '<w:r><w:t xml:space="preserve">' +
          (node.parentElement.tagName === "OL"
            ? Array.from(node.parentElement.children).indexOf(node) + 1 + ". "
            : "• ") +
          "</w:t></w:r>";
    }
    node.childNodes.forEach(visit);
    if (block) {
      flush();
      align = prev;
    }
  }
  visit(root);
  flush();
  return result || "<w:p/>";
}
