import { build } from "vite";
import { readFile, writeFile, mkdir } from "node:fs/promises";

// Build the local demo without any network dependencies, including the QR decoder.
process.env.VITE_USE_FIREBASE = "false";
const result = await build({
  envDir: false,
  define: { "import.meta.env.VITE_USE_FIREBASE": JSON.stringify("false") },
  build: {
    write: false,
    modulePreload: false,
    cssCodeSplit: false,
    assetsInlineLimit: 300000,
    rolldownOptions: { output: { codeSplitting: false } },
  },
});
const entries = (Array.isArray(result) ? result : [result]).flatMap(
  (r) => r.output,
);
const scripts = entries.filter((e) => e.type === "chunk");
if (scripts.length !== 1) throw Error("Expected one script bundle.");
let css = entries.find((e) => e.fileName.endsWith(".css")).source;
let js = scripts[0].code;
const data = async (name, mime) =>
  "data:" +
  mime +
  ";base64," +
  (await readFile("public/" + name)).toString("base64");
for (const img of ["anna.webp", "meals.webp"]) {
  css = css.replaceAll("/" + img, await data(img, "image/webp"));
}
const logo = await data("favicon.svg", "image/svg+xml");
js = js.replaceAll("/favicon.svg", logo).replace(/<\/script/gi, "<\\/script");
if (
  css.includes("url(/") ||
  js.includes("firebaseapp.com") ||
  js.includes("import(")
)
  throw Error("External module or asset in offline build");
const html = (await readFile("index.html", "utf8"))
  .replace("/favicon.svg", logo)
  .replace("</head>", () => "<style>" + css + "</style></head>")
  .replace(
    '<script type="module" src="/src/main.jsx"></script>',
    () => '<script type="module">' + js + "</script>",
  );

const names = [
  "react",
  "react-dom",
  "scheduler",
  "lucide-react",
  "jsqr",
  "qrcode.react",
  "@fontsource-variable/dm-sans",
];
const licenses = await Promise.all(
  names.map(
    async (n) =>
      n + "\n\n" + (await readFile("node_modules/" + n + "/LICENSE", "utf8")),
  ),
);
await writeFile(
  "Third-Party-Notices.txt",
  licenses.join("\n\n--------------------------\n\n"),
);

await mkdir("docs", { recursive: true });
const notices = licenses
  .join("\n\n")
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;");
const built = html.replace(
  "</body>",
  () =>
    '<template id="third-party-notices"><pre>' +
    notices +
    "</pre></template></body>",
);
await writeFile("docs/index.html", built);
await writeFile("docs/.nojekyll", "");
console.log("Created docs/index.html for GitHub Pages or offline use.");
