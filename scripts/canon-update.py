"""Offline checks for the owning Dot. Run in a fresh private staging directory."""

import base64
import hashlib
import io
import json
import re
import stat
import sys
import tarfile
import unicodedata
import zipfile
from pathlib import Path
from typing import NamedTuple, Optional

MANIFEST = ".codex-plugin/plugin.json"
PACKAGE = "@tanaab/canon"
MAX_BYTES = 128 * 1024 * 1024


class File(NamedTuple):
    data: bytes
    executable: Optional[bool]


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def stable(version):
    require(re.fullmatch(r"(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*)){2}", version),
            "expected a stable npm version")
    return tuple(map(int, version.split(".")))


def check_paths(names):
    seen = set()
    for path in names:
        require(all(part not in ("", ".", "..") for part in path.split("/"))
                and not re.search(r"[\\:\x00-\x1f]", path), "unsafe archive path")
        key = unicodedata.normalize("NFC", path).casefold()
        require(key not in seen, "duplicate archive path")
        seen.add(key)
    for path in seen:
        require(not any(str(parent) in seen for parent in Path(path).parents),
                "file and directory collision")


def contents(data, npm=False):
    # Never extract to disk. Only regular files can enter the new archive.
    files = {}
    total = 0

    def add(path, size, mode, read):
        nonlocal total
        total += size
        require(0 <= size and total <= MAX_BYTES and len(files) < 20000, "archive too large")
        if npm:
            require(path.startswith("package/"), "expected npm package root")
            path = path[len("package/"):]
        require(path not in files, "duplicate archive path")
        data = read()
        require(len(data) == size, "truncated archive entry")
        files[path] = File(data, None if mode is None else bool(mode & 0o111))

    stream = io.BytesIO(data)
    if not npm and zipfile.is_zipfile(io.BytesIO(data)):
        with zipfile.ZipFile(stream) as archive:
            for entry in archive.infolist():
                if entry.is_dir():
                    continue
                mode = entry.external_attr >> 16
                require(stat.S_IFMT(mode) in (0, stat.S_IFREG), "non-regular ZIP entry")
                # ZIPs from non-Unix hosts may have no POSIX permissions.
                permissions = mode if entry.create_system == 3 and mode else None
                add(entry.orig_filename, entry.file_size, permissions, lambda: archive.read(entry))
    else:
        with tarfile.open(fileobj=stream, mode="r:gz") as archive:
            for entry in archive:
                if entry.isdir():
                    continue
                require(entry.isreg() and not entry.issparse(), "non-regular tar entry")
                add(entry.name, entry.size, entry.mode, lambda: archive.extractfile(entry).read())
    check_paths(files)
    return files


def package(registry, version, filename):
    release = registry["versions"][version]
    dist = release["dist"]
    require(release["name"] == PACKAGE and release["version"] == version
            and dist["tarball"] == f"https://registry.npmjs.org/{PACKAGE}/-/canon-{version}.tgz",
            "unexpected npm release")
    data = Path(filename).read_bytes()
    tokens = dist["integrity"].split()
    for algorithm in ("sha512", "sha384", "sha256"):
        if any(token.startswith(algorithm + "-") for token in tokens):
            digest = base64.b64encode(hashlib.new(algorithm, data).digest()).decode()
            require(f"{algorithm}-{digest}" in tokens, "npm integrity mismatch")
            break
    else:
        raise ValueError("missing supported npm integrity")
    if "shasum" in dist:
        require(hashlib.sha1(data).hexdigest() == dist["shasum"], "npm shasum mismatch")
    files = contents(data, npm=True)
    metadata = json.loads(files["package.json"].data)
    manifest = json.loads(files[MANIFEST].data)
    require(metadata["name"] == PACKAGE and metadata["version"] == version
            and manifest["name"] == "tanaab" and manifest["version"] == version,
            "package identity mismatch")
    return files


def snapshot(label):
    inventory = json.loads(Path(label + ".json").read_bytes())
    check_paths(item["path"] for item in inventory)
    files = contents(Path(label + ".archive").read_bytes())
    require({item["path"]: item["size_bytes"] for item in inventory}
            == {name: len(file.data) for name, file in files.items()}, "inventory mismatch")
    return files


def compare(expected, observed):
    require(expected.keys() == observed.keys(), "file content mismatch")
    for path, file in expected.items():
        actual = observed[path]
        if path == MANIFEST:
            # Plugin Creator may reserialize the compatibility manifest.
            require(json.loads(file.data) == json.loads(actual.data), "manifest mismatch")
        else:
            require(file.data == actual.data, "file content mismatch")
        if file.executable is not None and actual.executable is not None:
            require(file.executable == actual.executable, "executable flag mismatch")


def settings(manifest):
    # Preserve the saved presentation across successive upgrades. Never mask
    # changes to capabilities or unfamiliar configuration fields.
    config = json.loads(manifest.data)
    config.pop("description", None)
    for field in ("shortDescription", "longDescription", "defaultPrompt", "websiteURL"):
        config["interface"].pop(field, None)
    return config


def run(mode, installed):
    registry = json.loads(Path("registry.json").read_bytes())
    latest = registry["dist-tags"]["latest"]
    require(stable(latest) >= stable(installed), "refusing downgrade")
    candidate = package(registry, latest, "latest.tgz")
    if installed == latest or mode == "check":
        return {"version": latest, "status": "current" if installed == latest else "newer"}

    baseline = package(registry, installed, "installed.tgz")
    current = snapshot("before")
    require(baseline.keys() <= current.keys(), "missing package files")
    require(settings(current[MANIFEST]) == settings(baseline[MANIFEST]), "plugin settings drift")
    require({**settings(baseline[MANIFEST]), "version": latest} == settings(candidate[MANIFEST]),
            "plugin settings changed")
    require(all(current[path].data == file.data for path, file in baseline.items() if path != MANIFEST),
            "package file content mismatch")
    saved = json.loads(current[MANIFEST].data)
    candidate[MANIFEST] = candidate[MANIFEST]._replace(
        data=json.dumps({**saved, "version": latest}, ensure_ascii=False).encode())
    retained = {path: file for path, file in current.items() if path not in baseline}
    require(not retained.keys() & candidate.keys(), "unrelated file collision")
    expected = {**retained, **candidate}
    check_paths(expected)
    require("plugin.json" not in expected and "mcp.json" not in expected,
            "unexpected root manifest")
    require(".mcp.json" in baseline, "unknown tools configuration")
    for path in (p for p in baseline if p == ".mcp.json" or p.startswith("assets/")):
        require(baseline[path] == candidate.get(path), "presentation or tools changed")

    if mode == "verify":
        compare(expected, snapshot("after"))
        return {"version": latest, "status": "verified", "files": len(expected)}

    require(mode == "prepare", "expected check, prepare or verify")
    with tarfile.open("update.tgz", "x:gz") as archive:
        for path, file in candidate.items():
            entry = tarfile.TarInfo(path)
            entry.mode = 0o755 if file.executable else 0o644
            entry.size = len(file.data)
            archive.addfile(entry, io.BytesIO(file.data))
    compare(candidate, contents(Path("update.tgz").read_bytes()))
    return {"version": latest, "status": "prepared", "files": len(expected),
            "delete_paths": sorted(baseline.keys() - candidate.keys())}


if __name__ == "__main__":
    print(json.dumps(run(*sys.argv[1:])))
