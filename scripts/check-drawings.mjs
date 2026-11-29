// Re-renders every demo item on both model bodies and compares the drawings with the saved
// references in design/reference/ (one SVG, the source of truth, plus a PNG to look at).
//
//   npm run check:drawings              list the drawings that changed (exit code 1 if any did)
//   npm run check:drawings -- --update  save the current drawings as the new references
//
// Each item is drawn in context: a top with trousers and shoes, a bottom with a tee, and so on,
// always with the same pieces, skin tone and hair, so only a change to a drawing shows up.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const ts = require("typescript");
const Module = require("node:module");

// Load the app's TypeScript (and the "@/..." paths) directly, without a build.
const compile = (module, filename) => {
  const source = fs.readFileSync(filename, "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName: filename,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  });
  module._compile(outputText, filename);
};
Module._extensions[".ts"] = compile;
Module._extensions[".tsx"] = compile;
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (request.startsWith("@/")) request = path.join(root, request.slice(2));
  return resolve.call(this, request, ...rest);
};

const args = process.argv.slice(2);
const update = args.includes("--update");
const outIndex = args.indexOf("--out");
const refDir = outIndex >= 0 ? path.resolve(args[outIndex + 1]) : path.join(root, "design", "reference");

const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const Model = require(path.join(root, "components", "Model.tsx"));
const { wardrobeItems } = require(path.join(root, "lib", "mockData.ts"));
let sharp = null;
try {
  sharp = require("sharp"); // ships with Next; only needed for the PNGs
} catch {
  console.warn("sharp isn't available: comparing the SVGs only, no PNGs written.");
}

const byId = new Map(wardrobeItems.map((i) => [i.id, i]));
// The same companions for every item, per body.
const WITH = {
  feminine: { top: "i3", bottom: "i32", shoes: "i23" },
  masculine: { top: "i20", bottom: "i32", shoes: "i39" },
};
function outfitFor(item, style) {
  const w = WITH[style];
  const ids = {
    Tops: [item.id, w.bottom, w.shoes],
    Dresses: [item.id, w.shoes],
    Bottoms: [w.top, item.id, w.shoes],
    Outerwear: [w.top, item.id, w.bottom, w.shoes],
    Shoes: [w.top, w.bottom, item.id],
  }[item.category] ?? [w.top, w.bottom, w.shoes, item.id];
  return ids.map((id) => (id === item.id ? item : byId.get(id)));
}

function render(item, style) {
  const svg = renderToStaticMarkup(
    React.createElement(Model.default, { style, skinTone: Model.SKIN_TONES[2], outfit: outfitFor(item, style) }),
  );
  return svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
}

fs.mkdirSync(refDir, { recursive: true });
const changed = [];
const added = [];
for (const item of wardrobeItems) {
  for (const style of ["feminine", "masculine"]) {
    const name = `${item.id}-${style}`;
    const svgFile = path.join(refDir, `${name}.svg`);
    const svg = render(item, style);
    const before = fs.existsSync(svgFile) ? fs.readFileSync(svgFile, "utf8") : null;
    if (before === svg) continue;
    (before === null ? added : changed).push(`${name}  (${item.name})`);
    if (update || before === null) {
      fs.writeFileSync(svgFile, svg);
      if (sharp) await sharp(Buffer.from(svg), { density: 216 }).png().toFile(path.join(refDir, `${name}.png`));
    }
  }
}

if (added.length) console.log(`Saved ${added.length} new reference drawing(s):\n  ${added.join("\n  ")}`);
if (!changed.length) {
  console.log(`All ${wardrobeItems.length * 2} drawings match design/reference/.`);
} else if (update) {
  console.log(`Updated ${changed.length} reference drawing(s):\n  ${changed.join("\n  ")}`);
} else {
  console.log(`${changed.length} drawing(s) differ from design/reference/:\n  ${changed.join("\n  ")}`);
  console.log("If the change is intended, save it with: npm run check:drawings -- --update");
  process.exitCode = 1;
}
