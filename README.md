# PixelLine (PL)

A free photo editor with layers, masks, brushes and retouching. It runs in the browser, with no account and no server.
Built with React, Vite and Tailwind CSS. Sister app to Cutline and VectorLine.

## Run it on your computer

Open this folder in VS Code, open the terminal and run:

    npm install
    npm run dev

Then open the localhost address it prints, in your browser. On Windows, if PowerShell says running scripts is
disabled, use `npm.cmd install` and `npm.cmd run dev`. Opening index.html with a double click will not work.

## Put it online with Netlify

Connect the repository in Netlify. The settings are already in `netlify.toml` (build `npm run build`, publish `dist`).
Or run `npm run build` and drag the `dist` folder onto Netlify.

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/data/tools.js` | The toolbar: names, shortcut keys and help text |
| `src/data/lessons.js` | The lessons and their steps |
| `src/data/templates.js` | The starting designs |
| `src/data/scenes.js` | The practice pictures and backgrounds, painted by code |
| `src/data/library.js` | Shapes, palettes, font pairs and page sizes |
| `src/data/fonts.js` | The font list. The files are in `public/fonts` |
| `src/components/Stage.jsx` | The canvas and every tool you use on it |
| `src/components/Options.jsx` | The settings bar for each tool |
| `src/components/Panels.jsx` | Adjust, Layers, Library, Print, History and Learn |
| `src/components/Advanced.jsx` | The Advanced menus and floating boxes |
| `src/components/Save.jsx`, `Home.jsx` | The save window and the start screen |
| `src/lib/actions.js` | Every command: layers, masks, crop, fill and so on |
| `src/lib/compose.js` | Draws the layers together, with blending and effects |
| `src/lib/adjust.js`, `filters.js`, `gl.js` | Colour adjustments, filters and the WebGL code behind them |
| `src/lib/paint.js`, `select.js`, `warp.js` | Brushes, selections and liquify |
| `src/lib/inpaint.worker.js` | Remove object and spot healing |
| `src/lib/files.js`, `raster.js`, `pdf.js`, `colour.js` | Saving, opening, print files and colour profiles |
| `src/index.css` | Colours and shared styles. Change `--color-accent` for a new accent |

## Good to know

- Pictures are kept in the browser they were made in. Use Menu, then Save project file, for a backup.
- `.pixl` is the PixelLine file. It keeps every layer, mask, adjustment and filter changeable.
- PSD files open and save with layers. Text, shapes, masks and effects become picture layers. If you used adjustments,
  a layer called "Finished picture" on top shows the result.
- Editing is in 8 bit RGB. CMYK is previewed on screen and made when you save a PDF, PSD or TIFF.
- Remove background works on plain backdrops. Cut out subject is a best guess based on colour, not AI.
- Photos over 26 million pixels (12 million on phones) are opened a little smaller. RAW and HEIC photos do not open.
- Filters need WebGL 2, which all current browsers have.
- Fonts come from Fontsource (SIL Open Font Licence, or Apache 2.0 for a few). Colour profiles come from the colord
  project and are public domain (CC0).
