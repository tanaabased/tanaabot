import { createHash } from 'node:crypto';
import { readFile, realpath } from 'node:fs/promises';
import { relative, resolve, sep } from 'node:path';

import { loadManifest } from '@tanaab/openclaw-agent-system/manifest';

export default async function definitions(workspaceDir) {
  const root = await realpath(workspaceDir);
  const loaded = await loadManifest({
    workspaceDir: root,
    manifestPath: '.agent-system/agent.yaml',
  });
  if (loaded.status !== 'loaded') {
    const error = new Error(`manifest-${loaded.status}`);
    error.diagnostics = loaded.diagnostics;
    throw error;
  }
  async function resource(name) {
    const file = await realpath(resolve(root, name));
    const path = relative(root, file);
    if (path === '..' || path.startsWith(`..${sep}`))
      throw new Error('shared-guidance-outside-workspace');
    return readFile(file);
  }
  const partials = {};
  for (const name of [
    'metadata',
    'execution',
    'presentation',
    'dispatch',
    'request',
    'sync-source',
    'sync-worker',
  ]) {
    partials[name] = (await resource(`prompts/${name}-partial.md`)).toString();
  }
  if (loaded.manifest.automations.some(({ id }) => id === 'cloud-update')) {
    const digest = createHash('sha256')
      .update(await resource('scripts/canon-update.py'))
      .digest('hex');
    const guidance = await resource('prompts/cloud-update-partial.md');
    partials['cloud-update'] = `${guidance.toString().trim()}\n\nHelper SHA-256: ${digest}`;
  }
  const requests = JSON.parse(await resource('prompts/requests.json'));
  return { manifest: loaded.manifest, partials, requests };
}
