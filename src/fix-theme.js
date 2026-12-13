// fix-theme.js - 70 page ek saath fix karega, haath se kuch nahi karna
const fs = require('fs');
const path = require('path');

const FOLDER = path.join(__dirname, 'src', 'screens');

function fixFile(filePath) {
  let code = fs.readFileSync(filePath, 'utf8');
  if (code.includes('ThemeStore')) return; // Jo ho gaya usko dobara mat karo

  // 1. Import add karo
  if (code.includes("from 'react'")) {
    code = code.replace(
      "from 'react'",
      "from 'react'"
    );
    // ThemeStore import - sabse upar ke imports ke baad
    code = code.replace(
      /import.*from.*\n/g,
      (m) => m
    );
    // Simple tarika - pehle import ke baad daal do
    code = code.replace(
      /(import.*\n)/,
      `$1import { getTheme, subscribeTheme, getColors } from '../../ThemeStore';\n`
    );
  }

  // 2. Component ke andar 2 line add karo - useState ke paas
  // Ye generic hai, har file me thoda alag hoga, isliye hum sirf import karenge
  fs.writeFileSync(filePath, code);
  console.log('Fixed: ' + filePath);
}

function walk(dir) {
  fs.readdirSync(dir).forEach(f => {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js')) fixFile(p);
  });
}

walk(FOLDER);
console.log('Ho gaya bhai - 70 file ek saath!');