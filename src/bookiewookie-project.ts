import type { Project } from './content';
import { casePath, demoPath } from './bookiewookie/sample';

export const bookieWookieCasePath = casePath;

export const bookieWookieProject: Project = {
  slug: 'bookiewookie',
  name: 'BookieWookie',
  headline: 'BookieWookie, from manuscript to a readable edition',
  description: 'An author publishing studio. Edit a sample chapter, style its cover, and export a real EPUB or print proof from the interactive demo.',
  type: 'Publishing platform & author workflow',
  status: 'in-house',
  attribution: 'Product by NasyrTech / Interactive Labs demo',
  year: '2026',
  art: 'bookiewookie-cover',
  image: '/images/bookiewookie/cover.webp',
  alt: 'BookieWookie’s manuscript editor and live preview of The Lantern Library, a plum book cover and typeset chapter',
  demoPath,
  tags: ['Authoring', 'EPUB', 'Print proof', 'AI-assisted publishing'],
  categories: ['Apps', 'UI/UX', 'AI & automation'],
  related: [2, 6],
  brief: 'Give an author one place to make decisions about the manuscript, cover and edition before handing files to a retailer.',
  challenge: 'A draft can change after the cover and layout have been prepared. The same title, author and chapter text need to reach the finished edition when the author exports another proof.',
  body: [
    'An author should be able to correct a line, see it in a proof, and export the revised edition without guessing which file is current. BookieWookie brings those decisions into an author workspace. The Labs demo lets readers try that workflow with The Lantern Library, a short fictional manuscript.',
    'Start with a sample chapter or open a plain-text file. Adjust the title and byline, then choose a cover colour and reading layout. The edition preview shows the cover and the chapter together.',
    'The Labs demo is a browser-only slice of the product. It uses sample content and local file handling. The broader product includes manuscript import, writing assistance, illustrations, and publication preparation. Live retailer submission and account features are outside this demo.',
  ],
  application: 'The demo exports an EPUB with the revised chapter and edition metadata. Authors can also take a print proof to the browser’s print or PDF dialog.',
  takeaway: 'Carry the same manuscript and edition details through to the file an author takes away.',
  gallery: [
    { art: 'bookiewookie-design', title: 'A cover that belongs to the edition', copy: 'The Design step adjusts the cover colour and reading size while the same manuscript stays in view.' },
    { art: 'bookiewookie-proof', title: 'The handoff a reader can open', copy: 'The Proof step creates a reflowable EPUB from the edited chapter or opens a printable view.' },
  ],
};
