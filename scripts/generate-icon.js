const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');
const pngToIcoModule = require('png-to-ico');
const pngToIco = pngToIcoModule.default || pngToIcoModule;

const size = 256;
const canvas = createCanvas(size, size);
const ctx = canvas.getContext('2d');

// Background: dark circle
ctx.fillStyle = '#0E0E0E';
ctx.beginPath();
ctx.arc(128, 128, 120, 0, Math.PI * 2);
ctx.fill();

// Key shape - minimalist white key
ctx.strokeStyle = '#F5F5F5';
ctx.fillStyle = '#F5F5F5';
ctx.lineWidth = 12;
ctx.lineCap = 'round';
ctx.lineJoin = 'round';

// Key head (circle)
ctx.beginPath();
ctx.arc(100, 100, 36, 0, Math.PI * 2);
ctx.stroke();

// Inner hole
ctx.beginPath();
ctx.arc(100, 100, 14, 0, Math.PI * 2);
ctx.stroke();

// Key shaft
ctx.beginPath();
ctx.moveTo(130, 130);
ctx.lineTo(200, 200);
ctx.stroke();

// Key teeth
ctx.beginPath();
ctx.moveTo(165, 175);
ctx.lineTo(180, 160);
ctx.stroke();

ctx.beginPath();
ctx.moveTo(180, 190);
ctx.lineTo(195, 175);
ctx.stroke();

// Save PNG
const buildDir = path.join(__dirname, '..', 'build');
const pngPath = path.join(buildDir, 'icon.png');
const icoPath = path.join(buildDir, 'icon.ico');

fs.mkdirSync(buildDir, { recursive: true });
const buffer = canvas.toBuffer('image/png');
fs.writeFileSync(pngPath, buffer);

// Convert to ICO
pngToIco(pngPath).then(buf => {
  fs.writeFileSync(icoPath, buf);
  console.log('icon.ico created at', icoPath);
}).catch(err => {
  console.error('ICO conversion failed:', err);
});
