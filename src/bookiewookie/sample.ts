export const demoPath = '/labs/bookiewookie/';
export const casePath = '/case-studies/bookiewookie/';

export const sample = {
  title: 'The Lantern Library',
  author: 'Mira Vale',
  chapter: 'The book at the window',
  manuscript: 'On the night the sea swallowed the moon, Tess found a book glowing on the library sill. The cover was warm. When she opened it, a paper moth unfolded from the first page and landed on her coat.\n\n“Are you lost?” she asked. The moth shook a little dust from its wings and flew towards the locked archive. As it passed each shelf, a lantern woke inside the glass.\n\nTess fetched the key. The archive held a map of the town, but someone had drawn a new street in the margin. At the end of it was a door with her name on the brass plate.',
};

export const palettes = {
  plum: { label: 'Midnight plum', background: '#3d2546', foreground: '#fff1d4' },
  spruce: { label: 'Library green', background: '#214840', foreground: '#fff4dd' },
  brick: { label: 'Cinnamon red', background: '#843a32', foreground: '#fff1d4' },
} as const;

export const layouts = {
  classic: { label: 'Classic', fontSize: '1em', lineHeight: '1.6' },
  large: { label: 'Large type', fontSize: '1.22em', lineHeight: '1.75' },
} as const;

export type Edition = typeof sample & { palette: keyof typeof palettes; layout: keyof typeof layouts };
