# Burger Lab on NasyrTech Labs

The public demo is the static output from `npm run mobile:demo` in the Burger Lab app checkout. That build uses browser storage and a sample counter. It serves from `/labs/burger-lab/`.

To refresh the demo, rebuild from the Burger Lab app checkout and mirror the contents of `mobile/demo-dist/` into `public/labs/burger-lab/` here. Keep the generated entry page, its hashed assets and its ingredient, menu and model files together. Run the NasyrTech build and SEO checks, then test a pickup and a delivery order in the candidate build.

Portfolio data is in `src/burger-lab.ts`. The WebP files in `public/images/burger-lab/` are high-resolution browser captures of the menu, builder, exploded 3D view and sample checkout. The cover combines those captures.
