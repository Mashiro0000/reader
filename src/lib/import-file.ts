// Turns a picked file into plain text with paragraphs separated by blank lines.
// Everything runs on the device. Libraries load only when that file type is picked, to keep the app light.
// Word/PowerPoint/ePub/OpenDocument files are zip archives of XML; fflate (8 KB) unzips them.

export const ACCEPT = ".pdf,.docx,.pptx,.epub,.odt,.odp,.txt,.md,.html,.htm,.rtf";
export const MAX_PAGES = 500;

const ext = (name: string) => name.toLowerCase().split(".").pop() ?? "";
export const titleFromFile = (name: string) => name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();

/** Joins blocks into the app's text format: one paragraph per block, blank line between. */
const join = (blocks: string[]) => blocks.map((b) => b.replace(/[ \t ]+/g, " ").trim()).filter(Boolean).join("\n\n");

async function unzip(file: File) {
  const { unzipSync, strFromU8 } = await import("fflate");
  const files = unzipSync(new Uint8Array(await file.arrayBuffer()));
  return { files, read: (path: string) => (files[path] ? strFromU8(files[path]) : null) };
}

const xml = (s: string) => new DOMParser().parseFromString(s, "application/xml");
/** Text of each element with the given local name (namespace-agnostic), e.g. "p" for w:p / a:p / text:p. */
const paragraphs = (doc: Document, tag: string, textTag?: string) =>
  [...doc.getElementsByTagNameNS("*", tag)].map((p) =>
    textTag ? [...p.getElementsByTagNameNS("*", textTag)].map((t) => t.textContent).join("") : p.textContent ?? "");

/** Block-level text from HTML, keeping paragraph breaks. */
function htmlText(html: string) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script, style, nav, noscript").forEach((n) => n.remove());
  const blocks = [...doc.body.querySelectorAll("p, h1, h2, h3, h4, h5, h6, li, blockquote, pre, td")]
    .filter((el) => !el.querySelector("p, li"))
    .map((el) => el.textContent ?? "");
  return blocks.length ? join(blocks) : (doc.body.textContent ?? "").trim();
}

async function pdf(file: File) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf/pdf.worker.min.mjs"; // copied into public/ at build (scripts/copy-runtime.mjs)
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  if (doc.numPages > MAX_PAGES) throw new Error(`This PDF has ${doc.numPages} pages. Split it into parts of ${MAX_PAGES} pages or fewer.`);
  const pages: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const content = await (await doc.getPage(n)).getTextContent();
    // Rebuild lines from text pieces; a bigger-than-usual vertical gap starts a new paragraph.
    let out = "", lastY: number | null = null;
    for (const item of content.items) {
      if (!("str" in item)) continue;
      const y = item.transform[5];
      if (lastY !== null && Math.abs(y - lastY) > item.height * 1.8) out += "\n\n";
      else if (lastY !== null && Math.abs(y - lastY) > 1) out += " ";
      out += item.str;
      lastY = y;
    }
    pages.push(out);
  }
  const text = join(pages.join("\n\n").split(/\n{2,}/));
  if (!text) throw new Error("This PDF has no text to read (it may be scanned pictures). Reading scans isn't supported yet.");
  return text;
}

async function docx(file: File) {
  const { read } = await unzip(file);
  const body = read("word/document.xml");
  if (!body) throw new Error("This doesn't look like a Word document.");
  return join(paragraphs(xml(body), "p", "t"));
}

async function pptx(file: File) {
  const { files, read } = await unzip(file);
  const slides = Object.keys(files)
    .filter((p) => /^ppt\/slides\/slide\d+\.xml$/.test(p))
    .sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]));
  if (!slides.length) throw new Error("This presentation has no slides with text.");
  return join(slides.flatMap((s) => paragraphs(xml(read(s)!), "p", "t")));
}

async function odf(file: File) {
  const { read } = await unzip(file);
  const content = read("content.xml");
  if (!content) throw new Error("This doesn't look like an OpenDocument file.");
  // headings (text:h) and paragraphs (text:p) in document order
  return join([...xml(content).getElementsByTagNameNS("*", "*")]
    .filter((el) => el.localName === "p" || el.localName === "h").map((el) => el.textContent ?? ""));
}

async function epub(file: File) {
  const { read } = await unzip(file);
  const container = read("META-INF/container.xml");
  const opfPath = container && xml(container).getElementsByTagNameNS("*", "rootfile")[0]?.getAttribute("full-path");
  const opfText = opfPath && read(opfPath);
  if (!opfPath || !opfText) throw new Error("This ePub looks damaged.");
  const opf = xml(opfText);
  const base = opfPath.includes("/") ? opfPath.slice(0, opfPath.lastIndexOf("/") + 1) : "";
  const hrefs = new Map([...opf.getElementsByTagNameNS("*", "item")].map((i) => [i.getAttribute("id"), i.getAttribute("href")]));
  const chapters = [...opf.getElementsByTagNameNS("*", "itemref")]
    .map((r) => hrefs.get(r.getAttribute("idref")))
    .map((h) => h && read(base + decodeURIComponent(h)))
    .filter((c): c is string => !!c);
  if (!chapters.length) throw new Error("This ePub can't be read. It may be copy-protected (DRM).");
  return join(chapters.map(htmlText));
}

/** Rough RTF to text: drops control words and groups. Good enough for plain letters and notes. */
function rtf(src: string) {
  const text = src
    .replace(/\\par[d]?/g, "\n\n")
    .replace(/\{\\\*[^{}]*\}/g, "")
    .replace(/\\'([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\[a-z]+-?\d* ?/gi, "")
    .replace(/[{}]/g, "");
  return join(text.split(/\n{2,}/));
}

export async function extractText(file: File): Promise<string> {
  switch (ext(file.name)) {
    case "pdf": return pdf(file);
    case "docx": return docx(file);
    case "pptx": return pptx(file);
    case "odt": case "odp": return odf(file);
    case "epub": return epub(file);
    case "html": case "htm": return htmlText(await file.text());
    case "rtf": return rtf(await file.text());
    case "txt": case "md": return file.text();
    case "doc": case "ppt": case "xls":
      throw new Error("Old Office files (.doc, .ppt) can't be read. Open it in Word or PowerPoint and save as .docx or .pptx.");
    default:
      throw new Error("This file type isn't supported. Try PDF, Word (.docx), PowerPoint (.pptx), ePub, OpenDocument, HTML or text.");
  }
}
