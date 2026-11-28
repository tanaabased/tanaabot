import assert from 'node:assert/strict';
import { test } from 'bun:test';

import { connectionSettings, destinationUnavailable } from '../bin/tbd.js';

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
