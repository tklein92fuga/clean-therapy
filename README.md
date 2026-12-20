# Clean Therapy

A browser-based mechanical keyboard cleaning game built with React, TypeScript, Three.js, Rapier, Web Audio and Vite.

## Play

Download [the standalone HTML](dist/index.html) and open it in a WebGL 2 browser. The game saves locally. Only the optional Radio Paradise streams need internet access.

Use the mouse or keys 1–7 to select tools. Hold both mouse buttons and drag to pan, right-drag to rotate and scroll to zoom. WASD also moves the camera.

Lift caps with the puller. Click dirty caps on the mat to wash them, scrub orange marks with the swab and blue marks with the wet cloth. Click clean caps in the water to move them to the mat. Dry them with the air dryer and click to refit.

## Development

Use Node.js 24 and run the following commands.

```sh
npm ci
npm run dev
```

Run `npm run build` to regenerate the single-file build in `dist/index.html`. Run `npm test` with Microsoft Edge installed for the browser checks. The radio check needs internet access.
