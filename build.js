require("esbuild")
  .build({
    entryPoints: ["src/index.ts"],
    bundle: true,
    minify: true,
    outfile: "dist/latest.js",
    format: "iife",
    platform: "browser",
  })
  .catch(() => process.exit(1));
