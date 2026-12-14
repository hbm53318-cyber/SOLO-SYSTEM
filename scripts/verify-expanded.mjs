import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const required = [
  "expanded/index.html",
  "expanded/app.js",
  "expanded/styles.css",
  "expanded/sw.js",
  "expanded/manifest.webmanifest",
  "expanded/camera.js",
  "expanded/trainer3d.js"
];

const failures = [];
for (const file of required) {
  if (!existsSync(resolve(root, file))) failures.push("Missing required file: " + file);
}

const read = (file) => readFileSync(resolve(root, file), "utf8");
const html = read("expanded/index.html");
const app = read("expanded/app.js");
const sw = read("expanded/sw.js");

const htmlIds = [...html.matchAll(/\\bid=["']([^"']+)["']/g)].map((match) => match[1]);
const idSet = new Set(htmlIds);
const duplicateIds = htmlIds.filter((id, index) => htmlIds.indexOf(id) !== index);
if (duplicateIds.length) failures.push("Duplicate HTML IDs: " + [...new Set(duplicateIds)].join(", "));

const appIds = [...new Set([...app.matchAll(/\\$\\(["']([^"']+)["']\\)/g)].map((match) => match[1]))];
const missingIds = appIds.filter((id) => !idSet.has(id));
if (missingIds.length) failures.push("JavaScript references missing HTML IDs: " + missingIds.join(", "));

const imagePaths = [...new Set([...app.matchAll(/(?:formImage|mentorImage)\\s*:\\s*["']([^"']+)["']/g)].map((match) => match[1]))];
const missingImages = imagePaths.filter((path) => !existsSync(resolve(root, "expanded", path)));
if (missingImages.length) failures.push("Missing mentor artwork: " + missingImages.join(", "));

const localAssets = [...html.matchAll(/(?:src|href)=["']((?:\\.\\.?\\/)[^"']+)["']/g)].map((match) => match[1]).filter((path) => !path.startsWith("#"));
const missingLocalAssets = localAssets.filter((path) => !existsSync(resolve(root, "expanded", path)));
if (missingLocalAssets.length) failures.push("Missing local assets referenced by index.html: " + missingLocalAssets.join(", "));

const swAssetsBlock = sw.match(/const APP_FILES\\s*=\\s*\\[(.*?)\\];/s);
if (!swAssetsBlock) failures.push("Service worker APP_FILES list not found.");
else {
  const swAssets = [...swAssetsBlock[1].matchAll(/["']([^"']+)["']/g)].map((match) => match[1]);
  const missingCachedAssets = swAssets.filter((path) => !existsSync(resolve(root, "expanded", path)));
  if (missingCachedAssets.length) failures.push("Missing service-worker cache assets: " + missingCachedAssets.join(", "));
}

if (!app.includes("async function refreshSession()")) failures.push("Session refresh handler is missing.");
if (!/split\\(\\/\\\\r\\?\\\\n\\/\\)/.test(app)) failures.push("Challenge steps must split on real line breaks.");
if (!sw.includes("solo-system-v9-session-refresh-challenge-lines")) failures.push("Service-worker cache version was not updated.");

if (failures.length) {
  console.error("Expanded edition verification failed:");
  for (const failure of failures) console.error(" - " + failure);
  process.exitCode = 1;
} else {
  console.log("Expanded edition checks passed.");
  console.log(" - " + htmlIds.length + " unique HTML IDs checked");
  console.log(" - " + appIds.length + " JavaScript ID references checked");
  console.log(" - " + imagePaths.length + " mentor artwork paths checked");
  console.log(" - " + localAssets.length + " local HTML assets checked");
}
