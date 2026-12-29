import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  rmSync,
  symlinkSync,
} from 'node:fs';
import { join, relative, resolve } from 'node:path';

const sourceRoot = resolve('.agents/skills');
const targetRoot = resolve('.claude/skills');
const skippedSkills = new Set(['expo-sqlite']);

if (!existsSync(sourceRoot)) {
  process.exit(0);
}

mkdirSync(targetRoot, { recursive: true });

for (const entry of readdirSync(sourceRoot, { withFileTypes: true })) {
  if (!entry.isDirectory() && !entry.isSymbolicLink()) {
    continue;
  }
  if (skippedSkills.has(entry.name)) {
    continue;
  }

  const sourcePath = join(sourceRoot, entry.name);
  const targetPath = join(targetRoot, entry.name);

  if (existsSync(targetPath)) {
    const stats = lstatSync(targetPath);
    if (stats.isSymbolicLink()) {
      continue;
    }
    rmSync(targetPath, { recursive: true, force: true });
  }

  const relativeTarget = relative(targetRoot, sourcePath);

  try {
    symlinkSync(
      relativeTarget,
      targetPath,
      process.platform === 'win32' ? 'junction' : 'dir',
    );
  } catch {
    cpSync(sourcePath, targetPath, { recursive: true });
  }
}
