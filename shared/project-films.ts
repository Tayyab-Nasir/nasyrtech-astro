export const projectFilmEndpoint = '/api/project-films/';
export const filmPlaybackPath = (asset: string) => asset.replace('/videos/', projectFilmEndpoint);

// The static binding may omit Content-Length inside the Worker. The build
// verifies these lengths against the published files before creating a release.
export const projectFilmBytes: Readonly<Record<string, number>> = {
  '/videos/gap-campaign.mp4': 17706037,
  '/videos/onenote-explainer.mp4': 8364223,
};
