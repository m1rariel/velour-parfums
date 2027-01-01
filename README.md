# Velour Paris

[Live demo](https://m1rariel.github.io/velour-parfums/)

A fictional French botanical perfume house presented as a scroll-driven editorial. Explore three fragrances, follow the top, heart and base notes of each one, then find a match in a three-question scent finder.

![Rose Minuit with a gold-capped flacon and dark garden roses](docs/preview.jpg)

## Run locally

Use Node.js 22.12+ and npm.

```sh
npm install
npm run dev
```

`npm run build` runs strict type checking with vue-tsc and writes a static production build to `dist/`. Run `npm run preview` to serve it locally. Vite uses a relative base (`./`) so the files can be served from a subdirectory.

## Explore

- Drag the bottle horizontally with a mouse or touch, or focus it and press the left and right arrow keys. Use the circular controls to change fragrances.
- Scroll to **Scent notes** to lift the cap and release the petals. Select any fragrance in **The collection** to return to its bottle.
- Choose **Find your scent**. Each answer votes for one perfume. A three-way tie uses the final preference. Go back to change a choice, start again, or press Escape to close.
- This portfolio demo has no checkout, analytics or backend. Answers stay in memory.

## Implementation

Vue 3, strict TypeScript, Vite and Three.js. The WebGL 2 scene loads separately. The model uses a rounded glass body, lathed atomizer and cap, canvas-printed labels and curved petal meshes. A custom GLSL shader approximates refraction, the liquid surface and studio reflections using the flower imagery. Rendering pauses when the scene leaves the viewport.

Reduced motion removes idle movement, cursor tilt, automatic spins, smooth scrolling and CSS transitions. Browsers without WebGL 2, or with a lost context, display locally rendered stills. Fragrance selection, navigation and the quiz remain available.

## Asset credits

- The rose, magnolia, iris and atelier still lifes were generated for this project with OpenAI ImageGen and encoded locally as WebP.
- The floral mark, favicon, labels, shaders and 3D models were created for Velour. The fallback images and preview are renders of this site.
- [Cormorant Garamond](https://github.com/CatharsisFonts/Cormorant) by the Cormorant Project Authors. Regular and italic Latin WOFF2 files from [Fontsource](https://fontsource.org/fonts/cormorant-garamond), distributed under the [SIL Open Font License 1.1](public/fonts/OFL.txt). Supporting text uses the system sans-serif stack.
