const fs = require('fs');
const path = require('path');

const targetPath = path.join(
  __dirname,
  '..',
  'node_modules',
  '@expo',
  'ngrok-bin',
  'index.js'
);

const patchedSource = `try {
  const fs = require("fs");
  const path = require("path");
  const suffix = process.platform === "win32"
    ? (process.arch === "arm64" ? "x64" : process.arch)
    : process.arch;

  const binaryName = process.platform === "win32" ? "ngrok.exe" : "ngrok";
  const packageName = "@expo/ngrok-bin-" + process.platform + "-" + suffix;

  try {
    module.exports = require.resolve(packageName + "/" + binaryName);
  } catch (resolveError) {
    const pnpmStore = path.join(__dirname, "..", "..", ".pnpm");
    const packageDirPrefix = packageName.replace("/", "+") + "@";
    const match = fs.existsSync(pnpmStore)
      ? fs.readdirSync(pnpmStore).find((entry) => entry.startsWith(packageDirPrefix))
      : null;
    const pnpmBinaryPath = match
      ? path.join(pnpmStore, match, "node_modules", packageName, binaryName)
      : null;

    module.exports = pnpmBinaryPath && fs.existsSync(pnpmBinaryPath)
      ? pnpmBinaryPath
      : null;
  }
} catch (e) {
  module.exports = null;
}
`;

if (!fs.existsSync(targetPath)) {
  console.warn(`Skipping ngrok binary patch, file not found: ${targetPath}`);
  process.exit(0);
}

const currentSource = fs.readFileSync(targetPath, 'utf8');
if (currentSource === patchedSource) {
  console.log('Expo ngrok binary patch already applied.');
  process.exit(0);
}

fs.writeFileSync(targetPath, patchedSource, 'utf8');
console.log('Applied Expo ngrok binary patch for Windows arm64.');
