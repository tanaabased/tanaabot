# tbd

[`tbd`](./bin/tbd.js) runs one SQL command against PostgreSQL and prints the result rows as JSON.
It is included with [Tanaabot](./README.md).

> [!NOTE]
> [Tanaboot](./TANABOOT.md) installs `tbd` on `PATH`. In Codex Cloud, `tbd` uses the Cloud TCP
> proxy. Run it through the approved outer executor from a Cloud environment with access to the
> database. Outside Codex Cloud, `tbd` connects directly.

- [Usage](#usage)
- [CLI options](#cli-options)
  - [`-c`, `--command`](#-c---command)
  - [`--host`](#--host)
  - [`--port`](#--port)
  - [`--user`](#--user)
  - [`--database`](#--database)
  - [`--debug`](#--debug)
  - [`--version`](#--version)
  - [`-h`, `--help`](#-h---help)

## Usage

For password authentication, `tbd` checks `TBD_PASSWORD`, `PGPASSWORD`, then a PostgreSQL password
file. Set `PGPASSFILE` to select a password file explicitly.

```sh
# use the current environment
tbd -c 'SELECT 1 AS connected'

# select a Tanaab database for this invocation
tbd --host db2 --database postgres -c 'SELECT current_database()'
```

Exit status is `0` on success, `1` for a configuration, connection or query failure, and `2` for
missing or malformed command arguments. Query results go to stdout and diagnostics go to stderr.

## CLI options

An explicit option overrides its `TBD_*` environment variable, then the corresponding PostgreSQL
variable. Run `tbd --help` to see the defaults resolved from the current environment.

### `-c`, `--command`

| Field       | Value                   |
| ----------- | ----------------------- |
| Default     | Required for queries    |
| Values      | One nonempty SQL string |
| Description | Run the supplied SQL    |

### `--host`

| Field       | Value                                                                       |
| ----------- | --------------------------------------------------------------------------- |
| Environment | `TBD_HOST`, then `PGHOST`                                                   |
| Default     | `localhost`                                                                 |
| Values      | Hostname, IP address, or a local PostgreSQL socket directory in direct mode |
| Description | Select the database host                                                    |

For `db1` or `db2`, `tbd` tries the corresponding `tanaab.net` hostname first. It tries the
literal name only if the destination cannot be reached before authentication.

### `--port`

| Field       | Value                          |
| ----------- | ------------------------------ |
| Environment | `TBD_PORT`, then `PGPORT`      |
| Default     | `5432`                         |
| Values      | An integer from `1` to `65535` |
| Description | Select the PostgreSQL port     |

### `--user`

| Field       | Value                           |
| ----------- | ------------------------------- |
| Environment | `TBD_USER`, then `PGUSER`       |
| Default     | The operating system user       |
| Values      | A PostgreSQL role name          |
| Description | Select the role used to connect |

### `--database`

| Field       | Value                                 |
| ----------- | ------------------------------------- |
| Environment | `TBD_DATABASE`, then `PGDATABASE`     |
| Default     | The resolved database user            |
| Values      | A PostgreSQL database name            |
| Description | Select the database that receives SQL |

### `--debug`

| Field       | Value                               |
| ----------- | ----------------------------------- |
| Environment | `TBD_DEBUG`, then `RUNNER_DEBUG`    |
| Default     | Off                                 |
| Values      | Flag or truthy environment value    |
| Description | Write connection progress to stderr |

Set `TBD_DEBUG=0` to suppress diagnostics enabled by `RUNNER_DEBUG=1`.

### `--version`

Print the installed version and exit.

### `-h`, `--help`

Print usage, public options, resolved defaults and environment variables, then exit.
