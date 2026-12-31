import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { Archive } = globalThis.Bun;
const script = fileURLToPath(new URL('../scripts/canon-update.py', import.meta.url));
const manifest = '.codex-plugin/plugin.json';
const previous = '1.9.0';
const latest = '1.10.0';

function files(version) {
  return {
    'package.json': JSON.stringify({ name: '@tanaab/canon', version }),
    [manifest]: JSON.stringify({ name: 'tanaab', version, interface: { displayName: 'Canon' } }),
    '.mcp.json': '{}',
    'assets/logo.png': Buffer.from([0, 255]),
    [version === previous ? 'old.md' : 'new.md']: 'guide',
  };
}

async function fixture() {
  const cwd = mkdtempSync(join(tmpdir(), 'canon-update-'));

  const save = (name, data) => writeFileSync(join(cwd, name), data);
  function python(source, input, ...args) {
    return execFileSync('python3', ['-I', '-c', source, ...args], { cwd, input });
  }
  const registry = { 'dist-tags': { latest }, versions: {} };
  const metadata = () => save('registry.json', JSON.stringify(registry));
  async function pack(version, entries, executable) {
    const archive = new Archive(
      Object.fromEntries(Object.entries(entries).map(([path, data]) => ['package/' + path, data])),
      { compress: 'gzip' },
    );
    let bytes = await archive.bytes();
    if (executable) {
      bytes = python(
        `
import sys, tarfile
src = tarfile.open(fileobj=sys.stdin.buffer, mode='r|gz')
with src, tarfile.open(fileobj=sys.stdout.buffer, mode='w|gz') as dest:
    for entry in src:
        entry.mode = 0o7755 if entry.name == sys.argv[1] else 0o664
        dest.addfile(entry, src.extractfile(entry))
`,
        bytes,
        'package/' + executable,
      );
    }
    save(version === latest ? 'latest.tgz' : 'installed.tgz', bytes);
    registry.versions[version] = {
      name: '@tanaab/canon',
      version,
      dist: {
        tarball: `https://registry.npmjs.org/@tanaab/canon/-/canon-${version}.tgz`,
        integrity: 'sha512-' + createHash('sha512').update(bytes).digest('base64'),
        shasum: createHash('sha1').update(bytes).digest('hex'),
      },
    };
    metadata();
  }
  async function snapshot(label, entries) {
    save(label + '.archive', await new Archive(entries, { compress: 'gzip' }).bytes());
    save(
      label + '.json',
      JSON.stringify(
        Object.entries(entries).map(([path, data]) => ({
          path,
          size_bytes: Buffer.byteLength(data),
        })),
      ),
    );
  }
  function run(mode, version = previous, failure) {
    const result = spawnSync('python3', ['-I', script, mode, version], { cwd, encoding: 'utf8' });
    if (failure) {
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, failure);
      if (mode !== 'verify') assert.equal(existsSync(join(cwd, 'update.tgz')), false);
      return;
    }
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  }
  await pack(latest, files(latest));
  return {
    pack,
    python,
    run,
    snapshot,
    save,
    metadata,
    registry,
    cwd,
    [Symbol.dispose]() {
      rmSync(cwd, { recursive: true, force: true });
    },
  };
}

test('should check integrity on a no-op and prepare no archive for equal or older versions', async () => {
  using context = await fixture();
  const { run, registry, metadata, cwd } = context;
  assert.equal(run('check', latest).status, 'current');
  assert.equal(existsSync(join(cwd, 'update.tgz')), false);
  run('prepare', '2.0.0', /downgrade/);
  run('prepare', '1.0.0-beta.1', /stable/);
  registry['dist-tags'].latest = '2.0.0-rc.1';
  metadata();
  run('check', previous, /stable/);
  registry['dist-tags'].latest = latest;
  const dist = registry.versions[latest].dist;
  const url = dist.tarball;
  dist.tarball = 'https://example.org/replacement.tgz';
  metadata();
  run('check', latest, /unexpected npm release/);
  dist.tarball = url;
  dist.shasum = '0'.repeat(40);
  metadata();
  run('check', latest, /shasum mismatch/);
  dist.integrity = 'sha512-invalid';
  metadata();
  run('check', latest, /integrity mismatch/);
});

test('should preserve executable files, strip unsafe modes and detect lost execute bits', async () => {
  using context = await fixture();
  const { pack, python, snapshot, run, cwd, save } = context;
  const candidate = { ...files(latest), 'bin/merge.ts': '#!/usr/bin/env bun' };
  await pack(previous, files(previous));
  await pack(latest, candidate, 'bin/merge.ts');
  await snapshot('before', files(previous));
  run('prepare');
  const modes = JSON.parse(
    python(`
import json, tarfile, zipfile
with tarfile.open('update.tgz') as archive:
    print(json.dumps({entry.name: entry.mode for entry in archive}))
    for name, host in [('no-modes.zip', 0), ('stripped.zip', 3)]:
        with zipfile.ZipFile(name, 'w') as snapshot:
            for entry in archive:
                item = zipfile.ZipInfo(entry.name)
                item.create_system = host
                item.external_attr = 0o100644 << 16 if host == 3 else 0x20
                snapshot.writestr(item, archive.extractfile(entry).read())
`),
  );
  assert.equal(modes['bin/merge.ts'], 0o755);
  assert.equal(modes['new.md'], 0o644);
  const upload = readFileSync(join(cwd, 'update.tgz'));
  const entries = await new Archive(upload).files();
  candidate[manifest] = await entries.get(manifest).text();
  await snapshot('after', candidate);
  run('verify', previous, /executable flag mismatch/);
  save('after.archive', upload);
  assert.equal(run('verify').status, 'verified');
  save('after.archive', readFileSync(join(cwd, 'stripped.zip')));
  run('verify', previous, /executable flag mismatch/);
  save('after.archive', readFileSync(join(cwd, 'no-modes.zip')));
  assert.equal(run('verify').status, 'verified');
});

test('should overlay a newer package, remove only obsolete files and verify the entire saved release', async () => {
  using context = await fixture();
  const { pack, snapshot, run, cwd, save } = context;
  const extra = { 'personal.md': 'mine' };
  const customized = files(previous);
  const original = JSON.parse(customized[manifest]);
  original.interface.defaultPrompt = ['First', 'Second'];
  customized[manifest] = JSON.stringify(original);
  await pack(previous, files(previous));
  await snapshot('before', { ...customized, ...extra });
  assert.equal(run('check').status, 'newer');
  assert.deepEqual(run('prepare').delete_paths, ['old.md']);
  const archive = new Archive(readFileSync(join(cwd, 'update.tgz')));
  const entries = await archive.files();
  assert.deepEqual([...entries.keys()].sort(), Object.keys(files(latest)).sort());
  const saved = { ...extra };
  for (const [path, file] of entries) saved[path] = Buffer.from(await file.arrayBuffer());
  assert.deepEqual(JSON.parse(saved[manifest]), { ...original, version: latest });
  saved[manifest] = JSON.stringify(JSON.parse(saved[manifest]), null, 2);
  await snapshot('after', saved);
  assert.deepEqual(run('verify'), { status: 'verified', version: latest, files: 6 });
  save('after.json', '[]');
  run('verify', previous, /inventory mismatch/);
  await snapshot('after', { ...saved, 'old.md': 'guide' });
  run('verify', previous, /file content mismatch/);
  await snapshot('after', { ...saved, 'personal.md': 'lost' });
  run('verify', previous, /file content mismatch/);
});

test('should stop before packaging for uncertain ownership, unsafe paths and presentation changes', async () => {
  using context = await fixture();
  const { pack, snapshot, run } = context;
  await pack(previous, files(previous));
  await snapshot('before', { ...files(previous), 'old.md': 'edited' });
  run('prepare', previous, /file content mismatch/);
  await snapshot('before', { ...files(previous), 'new.md': 'mine' });
  run('prepare', previous, /unrelated file collision/);
  await snapshot('before', files(previous));
  const changed = JSON.parse(files(latest)[manifest]);
  changed.interface.capabilities = ['Write'];
  await pack(latest, { ...files(latest), [manifest]: JSON.stringify(changed) });
  run('prepare', previous, /plugin settings changed/);
  await pack(latest, { ...files(latest), 'assets/logo.png': 'other' });
  run('prepare', previous, /presentation or tools changed/);
  await pack(latest, { ...files(latest), 'NEW.md': 'duplicate' });
  run('prepare', previous, /duplicate archive path/);
});
