// Packs the player and the React wrapper as private, self-contained package
// files (.tgz) that your own apps install straight from disk:
//
//   npm install "<path>/releases/vis-anima-player-<version>.tgz"
//
// The player package holds the single-file bundle (core, renderer and bridge
// inlined, no dependencies) and the type definitions of everything it uses.
// Types of the internal packages are reachable as `@vis-anima/player/core`,
// `/renderer` and `/bridge`. The React package depends on the player package.
// Both stay marked private, so a registry refuses them: they are never
// published by accident.
//
// Run with `npm run pack:private`, which builds first. Output goes to releases/.
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'releases');
const staging = join(out, 'staging');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const TYPE_PACKAGES = ['core', 'renderer', 'bridge', 'player'];

/**
 * Lists the files under a folder.
 *
 * @param dir - The folder.
 * @returns Absolute file paths.
 */
function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

/**
 * A relative import specifier from one file to another, in posix form.
 *
 * @param from - The importing file.
 * @param to - The imported file.
 * @returns Such as `../core/index.js`.
 */
function specifier(from, to) {
  const path = relative(dirname(from), to).split(sep).join('/');
  return path.startsWith('.') ? path : `./${path}`;
}

/**
 * Copies a package's type definitions, pointing its imports of the other
 * internal packages at their copies.
 *
 * @param pkg - Package folder name, such as `core`.
 * @param typesDir - The `types` folder being filled.
 * @param target - Rewrites `@vis-anima/<name>` for a file; returns the new specifier.
 */
function copyTypes(pkg, typesDir, target) {
  const dist = join(root, 'packages', pkg, 'dist');
  for (const file of files(dist).filter((f) => f.endsWith('.d.ts'))) {
    const dest = join(typesDir, pkg, relative(dist, file));
    mkdirSync(dirname(dest), { recursive: true });
    const text = readFileSync(file, 'utf8')
      .replace(/^\/\/# sourceMappingURL=.*$/m, '')
      .replace(/(['"])@vis-anima\/([a-z0-9-]+)\1/g, (whole, quote, name) => {
        const to = target(dest, name);
        return to ? `${quote}${to}${quote}` : whole;
      });
    writeFileSync(dest, text);
  }
}

/**
 * Writes a package.json and packs the folder into releases/.
 *
 * @param dir - The staged package.
 * @param manifest - Its package.json contents.
 * @returns The .tgz file name.
 */
function pack(dir, manifest) {
  writeFileSync(join(dir, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  const args = ['pack', '--pack-destination', relative(dir, out) || '.', '--json'];
  // Under `npm run`, run npm's own script with node, so no shell is needed;
  // otherwise npm is a .cmd file on Windows, which needs one.
  const npm = process.env.npm_execpath;
  const output = npm?.endsWith('.js')
    ? execFileSync(process.execPath, [npm, ...args], { cwd: dir, encoding: 'utf8' })
    : execFileSync('npm', args, {
        cwd: dir,
        encoding: 'utf8',
        shell: process.platform === 'win32',
      });
  return JSON.parse(output)[0].filename;
}

rmSync(staging, { recursive: true, force: true });
mkdirSync(staging, { recursive: true });

// The player: bundle plus every type it mentions.
const player = join(staging, 'player');
const playerTypes = join(player, 'types');
mkdirSync(player, { recursive: true });
for (const name of ['vis-anima-player.js', 'vis-anima-player.js.map'])
  cpSync(join(root, 'packages/player/dist-bundle', name), join(player, name));
cpSync(join(root, 'LICENSE'), join(player, 'LICENSE'));
for (const pkg of TYPE_PACKAGES)
  copyTypes(pkg, playerTypes, (file, name) =>
    TYPE_PACKAGES.includes(name) ? specifier(file, join(playerTypes, name, 'index.js')) : null,
  );
writeFileSync(
  join(player, 'README.md'),
  `# @vis-anima/player (private build ${version})\n\n` +
    'The Vis Anima avatar player: the `<vis-anima>` element and everything it needs, in one ' +
    'ES module with no dependencies. See docs/embedding.md in the Vis Anima repository.\n\n' +
    "```ts\nimport { defineVisAnimaElement } from '@vis-anima/player';\n" +
    "import type { Model } from '@vis-anima/player/core';\n```\n",
);
/**
 * Where a package's type definitions sit in the player package.
 *
 * @param pkg - Package folder name.
 * @returns The path.
 */
const typesOf = (pkg) => `./types/${pkg}/index.d.ts`;
const playerFile = pack(player, {
  name: '@vis-anima/player',
  version,
  private: true,
  license: 'MIT',
  description: 'Vis Anima avatar player: the <vis-anima> element, self-contained.',
  type: 'module',
  main: './vis-anima-player.js',
  types: typesOf('player'),
  exports: {
    '.': { types: typesOf('player'), default: './vis-anima-player.js' },
    './core': { types: typesOf('core') },
    './renderer': { types: typesOf('renderer') },
    './bridge': { types: typesOf('bridge') },
    './package.json': './package.json',
  },
});

// The React wrapper: its own code, using the player package above.
const react = join(staging, 'react');
const reactDist = join(root, 'packages/react/dist');
for (const file of files(reactDist).filter((f) => f.endsWith('.js') || f.endsWith('.d.ts'))) {
  const dest = join(react, 'dist', relative(reactDist, file));
  mkdirSync(dirname(dest), { recursive: true });
  const text = readFileSync(file, 'utf8')
    .replace(/^\/\/# sourceMappingURL=.*$/m, '')
    // Types of the internal packages come from the player package.
    .replace(/(['"])@vis-anima\/(core|renderer|bridge)\1/g, '$1@vis-anima/player/$2$1');
  writeFileSync(dest, text);
}
cpSync(join(root, 'LICENSE'), join(react, 'LICENSE'));
const reactFile = pack(react, {
  name: '@vis-anima/react',
  version,
  private: true,
  license: 'MIT',
  description: 'React component for the Vis Anima avatar player.',
  type: 'module',
  main: './dist/index.js',
  types: './dist/index.d.ts',
  exports: { '.': { types: './dist/index.d.ts', default: './dist/index.js' } },
  peerDependencies: { '@vis-anima/player': version, react: '>=19' },
});

rmSync(staging, { recursive: true, force: true });
console.log(`Packed into ${relative(root, out)}${sep}: ${playerFile}, ${reactFile}`);
