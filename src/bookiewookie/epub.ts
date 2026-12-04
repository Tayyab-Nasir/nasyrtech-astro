import { strToU8, zipSync } from 'fflate';
import { layouts, palettes, type Edition } from './sample';

const entities: Record<string, string> = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'};

function xml(value: string) {
  return value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g, '').replace(/[&<>"']/g, char => entities[char]);
}

function page(title: string, body: string) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en" xml:lang="en">
<head><title>${title}</title><link rel="stylesheet" type="text/css" href="edition.css"/></head>
<body>${body}</body></html>`;
}

export function epubBytes(edition: Edition) {
  const title = xml(edition.title);
  const author = xml(edition.author);
  const chapter = xml(edition.chapter);
  const paragraphs = edition.manuscript.trim().split(/\r?\n\s*\r?\n/);
  const palette = palettes[edition.palette];
  const layout = layouts[edition.layout];
  const id = 'urn:uuid:' + crypto.randomUUID();
  const modified = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const container = '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="EPUB/package.opf" media-type="application/oebps-package+xml"/></rootfiles></container>';
  const packageDocument = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="edition-id" xml:lang="en">
 <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
  <dc:identifier id="edition-id">${id}</dc:identifier><dc:title>${title}</dc:title><dc:creator>${author}</dc:creator><dc:language>en</dc:language>
  <meta property="dcterms:modified">${modified}</meta>
 </metadata>
 <manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
  <item id="cover" href="title.xhtml" media-type="application/xhtml+xml"/>
  <item id="chapter" href="chapter.xhtml" media-type="application/xhtml+xml"/>
  <item id="styles" href="edition.css" media-type="text/css"/>
 </manifest>
 <spine><itemref idref="cover"/><itemref idref="chapter"/></spine>
</package>`;
  const stylesheet = `body { font-family: Georgia, serif; font-size: ${layout.fontSize}; line-height: ${layout.lineHeight}; margin: 6%; }
.title-page { background-color: ${palette.background}; color: ${palette.foreground}; text-align: center; margin: 0; padding: 3em 1em; }
h1 { line-height: 1.15; } p { margin: 0 0 1em; }`;
  const printTitle = `<section epub:type="titlepage" class="title-page"><h1>${title}</h1><p>${author}</p></section>`;
  const printChapter = `<section epub:type="chapter"><h1>${chapter}</h1>${paragraphs.map(paragraph => `<p>${xml(paragraph).replace(/\r?\n/g, '<br/>')}</p>`).join('')}</section>`;
  const nav = `<nav epub:type="toc" id="toc"><h1>Contents</h1><ol><li><a href="title.xhtml">Title page</a></li><li><a href="chapter.xhtml">${chapter}</a></li></ol></nav>`;

  return zipSync({
    mimetype: [strToU8('application/epub+zip'), { level: 0 }],
    'META-INF/container.xml': strToU8(container),
    'EPUB/package.opf': strToU8(packageDocument),
    'EPUB/nav.xhtml': strToU8(page('Contents', nav)),
    'EPUB/title.xhtml': strToU8(page(title, printTitle)),
    'EPUB/chapter.xhtml': strToU8(page(chapter, printChapter)),
    'EPUB/edition.css': strToU8(stylesheet),
  });
}
