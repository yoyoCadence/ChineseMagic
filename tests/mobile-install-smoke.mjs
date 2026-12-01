import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const dist = new URL("../dist/", import.meta.url);
const read = path => readFileSync(new URL(path, dist));
const manifest = JSON.parse(read("manifest.webmanifest"));
assert.equal(manifest.short_name, "搖個籤");
assert.equal(manifest.display, "standalone");
assert.equal(manifest.scope, "./");
assert.equal(manifest.start_url, "./");
assert.ok(manifest.icons.some(icon => icon.purpose === "maskable"));

function checkIcon(path, size) {
  assert.match(path, /\?v=[a-f0-9]{8}$/);
  const [filename, version] = path.split("?v=");
  const bytes = read(filename);
  assert.equal(bytes.toString("hex", 0, 8), "89504e470d0a1a0a");
  assert.equal(bytes.readUInt32BE(16), size);
  assert.equal(bytes.readUInt32BE(20), size);
  assert.equal(createHash("sha1").update(bytes).digest("hex").slice(0, 8), version);
}

for (const page of ["index.html", "hexagram-library.html"]) {
  const html = read(page).toString("utf8");
  const touchIcon = html.match(/rel="apple-touch-icon" sizes="180x180" href="([^"]+)"/)?.[1];
  assert.ok(touchIcon);
  checkIcon(touchIcon, 180);
  const favicon = html.match(/rel="icon" type="image\/png" sizes="192x192" href="([^"]+)"/)?.[1];
  assert.ok(favicon);
  checkIcon(favicon, 192);
  const brandIcon = html.match(/class="brand-icon" src="([^"]+)"/)?.[1];
  assert.ok(brandIcon);
  checkIcon(brandIcon, 48);
  assert.match(html, /<title>搖個籤 ·/);
  assert.match(html, /<select id="site-theme">/);
  assert.match(html, /rel="manifest" href="manifest.webmanifest"/);
  assert.match(html, /name="apple-mobile-web-app-title" content="搖個籤"/);
  assert.match(html, /viewport-fit=cover/);
}
for (const icon of manifest.icons) checkIcon(icon.src, Number(icon.sizes.split("x")[0]));
console.log("Both pages reference the versioned iPhone and manifest icon assets.");
