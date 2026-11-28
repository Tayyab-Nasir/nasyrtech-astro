# Locations globe artwork

The globe uses Natural Earth’s 1:110m land polygons. Their simplified shorelines include the major continents and islands, the Caspian Sea cutout and Antarctica. The data is in the public domain and permits commercial use. [Dataset](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/) · [Source GeoJSON at the revision used](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/693f11422f4e08d2da4566b854dda53eb7c39fb3/geojson/ne_110m_land.geojson) · [Terms of use](https://www.naturalearthdata.com/about/terms-of-use/)

## Land mask

`public/images/locations/world-land.svg` contains a white land path over transparent water. The SVG has an intrinsic size and viewBox of 2048 × 1024. Its 127 polygons use even–odd filling to preserve the 128 source rings. Vertices are rounded to one decimal place in image space.

The input datum is WGS 84 with longitude first, as specified by OGC CRS84. The texture uses a plate carrée projection. Longitude spans −180° to +180° from left to right. Latitude spans +90° to −90° from top to bottom.

- Canvas pixel coordinates are `x = (longitude + 180) / 360 × width` and `y = (90 − latitude) / 180 × height`.
- On a Three.js sphere using the normal image-texture vertical flip, use `u = (longitude + 180) / 360` and `v = (latitude + 90) / 180`. The north pole sits at the image’s top edge.
- Sample the alpha channel for land coverage when drawing the globe. Transparent water has zero coverage.

## Initial view

`public/images/locations/globe-poster.webp` is a 960 × 960 transparent still. It uses the same geographic mask and an orthographic view centered on 33°N, 55°W with north up. The solid globe is centered at (480, 480), with radius 456 pixels and a 24-pixel margin. The outer glow extends up to 21 pixels into that margin. Projected dots trace the continents, and meridians and parallels are drawn every 15°.

To align a point with the poster, convert all angles to radians. Let φ be its latitude, φ₀ the view latitude, and Δλ its longitude minus the view longitude.

```text
x = 480 + 456 × cos(φ) × sin(Δλ)
y = 480 − 456 × (cos(φ₀) × sin(φ) − sin(φ₀) × cos(φ) × cos(Δλ))
depth = sin(φ₀) × sin(φ) + cos(φ₀) × cos(φ) × cos(Δλ)
```

A positive depth faces the viewer.

## Regeneration

From the project root, run the asset script in a Node environment with Sharp available. An optional path to the Sharp module can be supplied through `NASYR_SHARP_MODULE`. The script loads the local mask by default. Supplying the downloaded GeoJSON as its argument also regenerates the land mask.

```sh
node scripts/prepare-location-globe.mjs
node scripts/prepare-location-globe.mjs path/to/ne_110m_land.geojson
```

Both assets are served locally. The website build uses the checked-in files.
