import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { userInfo } from 'node:os';
import { fileURLToPath } from 'node:url';
import { test } from 'bun:test';

import { connectionSettings, destinationUnavailable } from '../bin/tbd.js';

const cli = fileURLToPath(new URL('../bin/tbd.js', import.meta.url));

test('help displays configured defaults and lists each TBD variable separately', () => {
  const output = execFileSync(
    process.execPath,
    ['--no-env-file', cli, '--help', '--user', 'flag-user'],
    {
      encoding: 'utf8',
      env: {
        NO_COLOR: '1',
        TBD_HOST: 'db2',
        PGHOST: 'pg-host',
        PGPORT: '5433',
        TBD_USER: 'wrapper-user',
        PGUSER: 'pg-user',
        TBD_PASSWORD: 'secret-fixture',
        PGSSLROOTCERT: '/missing-cert',
        RUNNER_DEBUG: '1',
      },
    },
  );
  assert.match(output, /--host HOST +Database host \[default: db2\]/);
  assert.match(output, /--port PORT +Database port \[default: 5433\]/);
  assert.match(output, /--user USER +Database user \[default: wrapper-user\]/);
  assert.match(output, /--database NAME +Database name \[default: wrapper-user\]/);
  assert.match(output, /--debug +Write connection progress to stderr \[default: on\]/);
  assert.doesNotMatch(output, /secret-fixture|flag-user/);
  assert.deepEqual(
    [...output.matchAll(/^ {2}(TBD_[A-Z]+) +\S/gm)].map((match) => match[1]),
    ['TBD_HOST', 'TBD_PORT', 'TBD_USER', 'TBD_DATABASE', 'TBD_PASSWORD', 'TBD_DEBUG'],
  );
});

test('help falls back to localhost, the default port and the operating system user', () => {
  const username = userInfo().username;
  const output = execFileSync(process.execPath, ['--no-env-file', cli, '--help'], {
    encoding: 'utf8',
    env: { NO_COLOR: '1', USER: username, USERNAME: username },
  });
  assert.match(output, /--host HOST +Database host \[default: localhost\]/);
  assert.match(output, /--port PORT +Database port \[default: 5432\]/);
  assert.match(output, /--debug +Write connection progress to stderr \[default: off\]/);
  for (const option of ['--user', '--database']) {
    const line = output.split('\n').find((line) => line.trimStart().startsWith(option));
    assert.ok(line.endsWith(`[default: ${username}]`), line);
  }
});

test('resolves each option over TBD and PostgreSQL environment settings', () => {
  const env = {
    TBD_HOST: 'db2',
    PGHOST: 'db1',
    TBD_USER: 'wrapper-user',
    PGUSER: 'postgres-user',
    TBD_PASSWORD: 'wrapper-password',
    PGPASSWORD: 'postgres-password',
    PGPORT: '5433',
    PGDATABASE: 'postgres-db',
    PGCONNECT_TIMEOUT: '2',
  };
  const settings = connectionSettings({ host: 'localhost', user: 'explicit-user' }, env, false);
  assert.deepEqual(settings.hosts, ['localhost']);
  assert.equal(settings.connectionTimeout, 2000);
  assert.deepEqual(settings.config, {
    database: 'postgres-db',
    password: 'wrapper-password',
    port: 5433,
    ssl: undefined,
    user: 'explicit-user',
  });
});

test('uses the resolved user as the database default and leaves passwords optional', () => {
  const { config } = connectionSettings({ user: 'explicit-user' }, { PGUSER: 'pg-user' }, false);
  assert.equal(config.database, 'explicit-user');
  assert.equal(config.password, undefined);
});

test('expands only supported Tanaab aliases and keeps TLS required when tunneling', () => {
  const proxySettings = connectionSettings({}, { PGHOST: 'db2', PGUSER: 'fixture' }, true);
  assert.deepEqual(proxySettings.hosts, ['db2.tanaab.net', 'db2']);
  assert.ok(proxySettings.config.ssl);
  assert.throws(
    () => connectionSettings({}, { PGHOST: 'db2', PGUSER: 'fixture', PGSSLMODE: 'disable' }, true),
    /PGSSLMODE/,
  );
  for (const host of ['localhost', 'lab-postgres', 'db2.tanaab.net', '::1']) {
    assert.deepEqual(connectionSettings({ host }, { PGUSER: 'fixture' }, false).hosts, [host]);
  }
});

test('retries only destination failures during a direct connection', () => {
  assert.equal(destinationUnavailable({ code: 'ENOTFOUND' }, false), true);
  assert.equal(destinationUnavailable({ code: 'ECONNREFUSED' }, false), true);
  for (const code of ['28P01', 'ERR_TLS_CERT_ALTNAME_INVALID', 'ECONNRESET']) {
    assert.equal(destinationUnavailable({ code }, false), false);
  }
});
