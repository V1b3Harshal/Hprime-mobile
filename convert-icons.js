const sharp = require('sharp');

async function convert() {
  const files = ['icon', 'adaptive-icon', 'splash-icon'];
  for (const file of files) {
    try {
      await sharp(`assets/${file}.jpg`).png().toFile(`assets/${file}.png`);
      console.log(`Converted ${file}.jpg to ${file}.png`);
    } catch (e) {
      console.error(`Error converting ${file}:`, e.message);
    }
  }
}

convert();
