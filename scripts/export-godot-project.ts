import fs from 'node:fs';
import path from 'node:path';
import { getGodotProjectFiles } from '../src/godot/godotProjectFiles';

const targetArg = process.argv[2] ?? 'godot-build';
const outputDir = path.resolve(process.cwd(), targetArg);

const files = getGodotProjectFiles();

fs.mkdirSync(outputDir, { recursive: true });

for (const file of files) {
  const destination = path.resolve(outputDir, file.path);
  const relative = path.relative(outputDir, destination);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error(`Refusing to write outside target directory: ${file.path}`);
  }
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, file.content, 'utf8');
}

console.log(`Exported ${files.length} Godot 4.3 project files to ${outputDir}`);
