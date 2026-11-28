#!/usr/bin/env bun
import { existsSync } from 'node:fs';
import { request } from 'node:http';
import { isIP } from 'node:net';
import process from 'node:process';
import { parseArgs } from 'node:util';

import pg from 'pg';
import { parse as parseConnectionString } from 'pg-connection-string';

import manifest from '../package.json' with { type: 'json' };

const SCRIPT_VERSION = manifest.version;
const HOST_ALIASES = new Set(['db1', 'db2']);
const DESTINATION_ERRORS = new Set([
  'EAI_AGAIN',
  'ECONNREFUSED',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'ENOTFOUND',
]);
const STYLE = {
  bold: '1',
  dim: '2',
  green: '1;32',
  red: '1;31',
  tp: '38;2;0;200;138',
  ts: '38;2;219;39;119',
};

class CommandError extends Error {}

class ProxyError extends CommandError {
  constructor(status) {
    super(`Cloud proxy refused the database connection (HTTP ${status}).`);
    this.status = status;
  }
}

function stylesheet(stream, { NO_COLOR, FORCE_COLOR }) {
  const enabled = !NO_COLOR && FORCE_COLOR !== '0' && (stream.isTTY || FORCE_COLOR !== undefined);
  return (style, value) => (enabled ? `\u001b[${STYLE[style]}m${value}\u001b[0m` : value);
}

function help(style, env) {
  const { host, port, user, database } = connectionInputs({}, env);
  const defaultValue = (value) =>
    style('dim', `[default: ${JSON.stringify(value ?? 'unset').slice(1, -1)}]`);
  return `Usage: ${style('bold', 'tbd')} -c SQL ${style('dim', '[TBD_*...] [options]')}

Run SQL and print rows as JSON. Connect directly or through the Codex Cloud proxy.

${style('tp', 'Options:')}
  -c, --command SQL    Run the supplied SQL
      --host HOST      Database host ${defaultValue(host)}
      --port PORT      Database port ${defaultValue(port)}
      --user USER      Database user ${defaultValue(user)}
      --database NAME  Database name ${defaultValue(database)}
      --debug          Write connection progress to stderr ${defaultValue(debugEnabled(env) ? 'on' : 'off')}
  -h, --help           Show this help
      --version        Show the installed version

${style('tp', 'Environment Variables:')}
  TBD_HOST      Same as --host
  TBD_PORT      Same as --port
  TBD_USER      Same as --user
  TBD_DATABASE  Same as --database
  TBD_PASSWORD  Database password, then PGPASSWORD or a password file
  TBD_DEBUG     Same as --debug. Set to 0 to suppress RUNNER_DEBUG.

Flags override TBD_* variables, which override PostgreSQL settings.
Use db1 or db2 as shorthand for the corresponding tanaab.net host.
`;
}

function tlsSettings(env, defaultMode, viaProxy) {
  const files = {
    sslrootcert: env.PGSSLROOTCERT,
    sslcert: env.PGSSLCERT,
    sslkey: env.PGSSLKEY,
  };
  const hasFiles = Object.values(files).some(Boolean);
  const mode = env.PGSSLMODE || defaultMode || (hasFiles ? 'verify-full' : undefined);
  if (!mode) return undefined;
  if (!viaProxy && mode === 'disable') return false;
  if (!['prefer', 'require', 'verify-ca', 'verify-full'].includes(mode)) {
    throw new CommandError('Use PGSSLMODE=require, verify-ca or verify-full for a TLS connection.');
  }

  const url = new URL('postgresql://localhost');
  url.searchParams.set('sslmode', mode === 'prefer' ? 'require' : mode);
  url.searchParams.set('uselibpqcompat', 'true');
  for (const [name, value] of Object.entries(files)) {
    if (value) url.searchParams.set(name, value);
  }
  try {
    return parseConnectionString(url.href).ssl;
  } catch {
    throw new CommandError('Could not load the PostgreSQL TLS settings. Check the mode and files.');
  }
}

function connectionInputs(options, env) {
  const host = options.host ?? (env.TBD_HOST || env.PGHOST || 'localhost');
  const port = options.port ?? (env.TBD_PORT || env.PGPORT || '5432');
  const user = options.user ?? (env.TBD_USER || env.PGUSER || pg.defaults.user);
  const database = options.database ?? (env.TBD_DATABASE || env.PGDATABASE || user);
  return { host, port, user, database };
}

export function connectionSettings(options, env, viaProxy) {
  const { host, port, user, database } = connectionInputs(options, env);
  const password = env.TBD_PASSWORD || env.PGPASSWORD;
  const timeout = env.PGCONNECT_TIMEOUT || '15';
  const socket = !viaProxy && host.startsWith('/');
  const dnsName = /^[a-z0-9][a-z0-9.-]*$/i.test(host);
  if (!socket && !dnsName && !isIP(host)) {
    throw new CommandError('Pass a single database hostname or IP address.');
  }
  if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
    throw new CommandError('Pass a database port between 1 and 65535.');
  }
  if (!user || !database) throw new CommandError('Pass a nonempty database user and name.');
  if (!/^\d+$/.test(timeout) || Number(timeout) > 2_147_483) {
    throw new CommandError('Set PGCONNECT_TIMEOUT to a whole number of seconds or 0.');
  }

  const alias = HOST_ALIASES.has(host.toLowerCase());
  const hosts = alias ? [`${host.toLowerCase()}.tanaab.net`, host] : [host];
  const tanaabHost = alias || /\.tanaab\.net\.?$/i.test(host);
  const ssl = tlsSettings(env, viaProxy || tanaabHost ? 'require' : undefined, viaProxy);
  return {
    hosts,
    connectionTimeout: Number(timeout) * 1000,
    config: { port: Number(port), user, password, database, ssl },
  };
}

function openTunnel(authority, timeout) {
  return new Promise((resolve, reject) => {
    const req = request({
      host: 'proxy',
      port: 8088,
      method: 'CONNECT',
      path: authority,
      headers: { Host: authority },
      agent: false,
    });
    const timer = timeout ? setTimeout(() => req.destroy(), timeout) : undefined;
    req.once('connect', (response, socket, head) => {
      clearTimeout(timer);
      if (response.statusCode !== 200) {
        socket.destroy();
        reject(new ProxyError(response.statusCode));
        return;
      }
      if (head.length) socket.unshift(head);
      resolve(socket);
    });
    req.once('error', () => {
      clearTimeout(timer);
      reject(new CommandError('Could not reach the Cloud TCP proxy.'));
    });
    req.end();
  });
}

function remainingTime(deadline) {
  if (!deadline) return 0;
  const remaining = Math.ceil(deadline - performance.now());
  if (remaining <= 0) throw new CommandError('Database connection timed out.');
  return remaining;
}

async function connect(host, config, viaProxy, deadline, debug) {
  debug('connect', host, viaProxy ? 'through the Cloud proxy' : 'directly');
  let socket;
  let client;
  try {
    if (viaProxy) {
      const authority = `${isIP(host) === 6 ? `[${host}]` : host}:${config.port}`;
      socket = await openTunnel(authority, remainingTime(deadline));

      // pg calls connect() on its stream. Signal that the tunnel is already open.
      const socketConnect = socket.connect;
      socket.connect = () => {
        socket.connect = socketConnect;
        queueMicrotask(() => socket.emit('connect'));
        return socket;
      };
    }
    client = new pg.Client({
      ...config,
      host,
      connectionTimeoutMillis: remainingTime(deadline),
      stream: socket,
    });
    // pg also emits an error for disconnects between queries.
    client.on('error', () => {});
    await client.connect();
  } catch (error) {
    socket?.destroy();
    await client?.end();
    if (deadline && performance.now() >= deadline) {
      throw new CommandError('Database connection timed out.');
    }
    throw error;
  }
  debug('connected', host);
  return client;
}

export function destinationUnavailable(error, viaProxy) {
  return viaProxy
    ? error instanceof ProxyError && [502, 504].includes(error.status)
    : DESTINATION_ERRORS.has(error.code);
}

async function query(sql, settings, viaProxy, debug) {
  const { hosts, connectionTimeout, config } = settings;
  const [primary, fallback] = hosts;
  const deadline = connectionTimeout ? performance.now() + connectionTimeout : 0;
  const client = await connect(primary, config, viaProxy, deadline, debug).catch((error) => {
    if (!fallback || !destinationUnavailable(error, viaProxy)) throw error;
    return connect(fallback, config, viaProxy, deadline, debug);
  });

  try {
    const result = await client.query(sql);
    return Array.isArray(result) ? result.flatMap(({ rows }) => rows) : result.rows;
  } catch (error) {
    if (error instanceof pg.DatabaseError) throw error;
    throw new CommandError('PostgreSQL did not return a query result. The query may have run.');
  } finally {
    await client.end();
  }
}

function commandOptions(args) {
  try {
    return parseArgs({
      args,
      options: {
        command: { type: 'string', short: 'c', multiple: true },
        host: { type: 'string' },
        port: { type: 'string' },
        user: { type: 'string' },
        database: { type: 'string' },
        debug: { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean' },
      },
    }).values;
  } catch {
    return {};
  }
}

function debugEnabled(env) {
  return /^(1|true|yes|on)$/i.test(env.TBD_DEBUG ?? env.RUNNER_DEBUG ?? '');
}

async function run(args, env) {
  const options = commandOptions(args);
  const stdout = stylesheet(process.stdout, env);
  const stderr = stylesheet(process.stderr, env);
  if (options.help || options.version) {
    process.stdout.write(options.help ? help(stdout, env) : `${SCRIPT_VERSION}\n`);
    return 0;
  }
  if (options.command?.length !== 1 || !options.command[0].trim()) {
    process.stderr.write(help(stderr, env));
    return 2;
  }

  const enabled = options.debug || debugEnabled(env);
  const debug = (verb, target, detail = '') => {
    if (!enabled) return;
    const action = verb === 'connected' ? stderr('green', verb) : stderr('tp', verb);
    const context = detail ? ` ${stderr('dim', detail)}` : '';
    process.stderr.write(
      `${stderr('dim', 'debug')}: ${action} ${stderr('ts', target)}${context}\n`,
    );
  };
  const viaProxy = existsSync('/etc/codex/network-policy.json');
  try {
    const settings = connectionSettings(options, env, viaProxy);
    // pgpass skips lookup when PGPASSWORD exists, including an empty value.
    if (env.PGPASSWORD === '') delete env.PGPASSWORD;
    const rows = await query(options.command[0], settings, viaProxy, debug);
    process.stdout.write(`${JSON.stringify(rows)}\n`);
    return 0;
  } catch (error) {
    process.stderr.write(`${stderr('red', 'error')}: ${errorMessage(error)}\n`);
    return 1;
  }
}

function errorMessage(error) {
  if (error instanceof CommandError) return error.message;
  if (error.code === '28P01' || error.code === '28000') {
    return 'PostgreSQL rejected authentication.';
  }
  if (error instanceof pg.DatabaseError && /^[0-9A-Z]{5}$/.test(error.code)) {
    return `PostgreSQL returned an error (SQLSTATE ${error.code}).`;
  }
  return 'Could not connect to PostgreSQL. Check the endpoint, authentication and TLS settings.';
}

if (import.meta.main) process.exitCode = await run(process.argv.slice(2), process.env);
