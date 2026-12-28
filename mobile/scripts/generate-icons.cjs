const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");

const assetsDir = path.join(__dirname, "..", "assets");

async function generate() {
  const outputs = [
    ["icon.svg", "icon.png"],
    ["adaptive-icon.svg", "adaptive-icon.png"],
  ];

  for (const [source, destination] of outputs) {
    const input = path.join(assetsDir, source);
    const output = path.join(assetsDir, destination);

    if (!fs.existsSync(input)) {
      throw new Error(`Missing icon source: ${input}`);
    }

    await sharp(input)
      .resize(1024, 1024, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(output);

    console.log(`Generated ${destination}`);
  }
}

generate().catch((error) => {
  console.error(error);
  process.exit(1);
});
