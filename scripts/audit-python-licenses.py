#!/usr/bin/env python3
"""Inventory installed Atlas runtime licenses without including audit-tool dependencies.

Run with the interpreter into which the Atlas requirements were installed. This is
an installed-artifact inventory, not legal advice or a vulnerability scanner.
"""

from __future__ import annotations

import argparse
from collections import defaultdict, deque
import hashlib
import importlib.metadata as metadata
import platform
from pathlib import Path
import re
import sys

try:
    from packaging.markers import default_environment
    from packaging.requirements import InvalidRequirement, Requirement
    from packaging.utils import canonicalize_name
except ImportError:
    # pip is available in a normal venv; packaging is an audit-tool dependency,
    # not an additional Atlas runtime dependency.
    from pip._vendor.packaging.markers import default_environment
    from pip._vendor.packaging.requirements import InvalidRequirement, Requirement
    from pip._vendor.packaging.utils import canonicalize_name


ROOT = Path(__file__).resolve().parent.parent
DEFAULT_REQUIREMENTS = (ROOT / "requirements.txt", ROOT / "tysu-atlas-service/requirements.txt")


def requirements_from(path: Path, seen: set[Path] | None = None) -> list[Requirement]:
    seen = set() if seen is None else seen
    path = path.resolve()
    if path in seen:
        return []
    seen.add(path)
    result = []
    for number, raw in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith(("-r ", "--requirement ")):
            result.extend(requirements_from(path.parent / line.split(maxsplit=1)[1], seen))
            continue
        if line.startswith(("-c ", "--constraint ")):
            # Constraints do not add runtime roots. Installed versions are checked
            # against each actual requirement during traversal.
            continue
        if line.startswith("-"):
            raise ValueError(f"Unsupported requirement option: {path.name}:{number}")
        line = re.split(r"\s+#", line, maxsplit=1)[0].strip()
        result.append(Requirement(line))
    return result


def active(requirement: Requirement, environment: dict[str, str], extras: set[str]) -> bool:
    if requirement.marker is None:
        return True
    return any(requirement.marker.evaluate({**environment, "extra": extra}) for extra in {"", *extras})


def dependency_graph(requirement_paths: list[Path]):
    environment = default_environment()
    installed = {canonicalize_name(dist.metadata["Name"]): dist for dist in metadata.distributions() if dist.metadata["Name"]}
    requested: dict[str, set[str]] = {}
    expanded: dict[str, frozenset[str]] = {}
    parents: dict[str, set[str]] = defaultdict(set)
    roots: set[str] = set()
    queue: deque[str] = deque()
    issues: set[str] = set()
    skipped: set[str] = set()

    def include(requirement: Requirement, parent: str):
        name = canonicalize_name(requirement.name)
        parents[name].add(parent)
        dist = installed.get(name)
        if dist is None:
            issues.add(f"Missing installed runtime dependency: {requirement} (from {parent})")
            return
        if requirement.specifier and not requirement.specifier.contains(dist.version, prereleases=True):
            issues.add(f"Installed {name}=={dist.version} does not satisfy {requirement} (from {parent})")
        extras = set(requirement.extras) | requested.get(name, set())
        if name not in requested or extras != requested[name]:
            requested[name] = extras
            queue.append(name)

    for requirement_path in requirement_paths:
        for requirement in requirements_from(requirement_path):
            if active(requirement, environment, set()):
                roots.add(canonicalize_name(requirement.name))
                include(requirement, "direct requirement")
            else:
                skipped.add(f"root: {requirement}")

    while queue:
        name = queue.popleft()
        extras = requested[name]
        if expanded.get(name) == frozenset(extras):
            continue
        expanded[name] = frozenset(extras)
        dist = installed[name]
        for raw in dist.requires or []:
            try:
                requirement = Requirement(raw)
            except InvalidRequirement:
                issues.add(f"Invalid Requires-Dist metadata in {name}: {raw}")
                continue
            if active(requirement, environment, extras):
                include(requirement, name)
            else:
                skipped.add(f"{name}: {requirement}")

    return installed, requested, roots, parents, issues, skipped


def license_evidence(dist):
    expressions = dist.metadata.get_all("License-Expression") or []
    legacy = (dist.metadata.get("License") or "").strip()
    classifiers = [item.removeprefix("License :: ") for item in dist.metadata.get_all("Classifier") or [] if item.startswith("License :: ")]
    declared = " OR ".join(expressions) or (legacy if legacy and legacy.upper() != "UNKNOWN" else " / ".join(classifiers))
    notes = []
    if not declared:
        declared = "UNRESOLVED: no license declaration"
        notes.append("No license declaration in installed metadata")
    elif not expressions:
        notes.append("Legacy license metadata; verify its interpretation")
        if len(declared) > 180:
            declared = " / ".join(classifiers) or "Legacy license text (see packaged notice)"
    files = []
    seen_hashes = set()
    prefix = Path(sys.prefix).resolve()
    for item in sorted(dist.files or [], key=str):
        relative = str(item).replace("\\", "/")
        lower = relative.lower()
        if ".dist-info/" not in lower:
            continue
        tail = lower.split(".dist-info/", 1)[1]
        if not (tail.startswith("licenses/") or re.match(r"(?:licen[cs]e|copying|notice|authors)(?:[./_-]|$)", tail)):
            continue
        path = Path(dist.locate_file(item)).resolve()
        if not path.is_relative_to(prefix) or not path.is_file():
            notes.append(f"License evidence unavailable or outside venv: {relative}")
            continue
        if path.stat().st_size > 1_000_000:
            notes.append(f"License evidence exceeds inventory limit: {relative}")
            continue
        content = path.read_bytes()
        digest = hashlib.sha256(content).hexdigest()
        if digest in seen_hashes:
            continue
        seen_hashes.add(digest)
        text = content.decode("utf-8", errors="replace").replace("\r\n", "\n").rstrip()
        files.append((relative, digest, text))
    if not files:
        notes.append("UNRESOLVED: no packaged license/notice text found")
    return declared, notes, files


def cell(text: str) -> str:
    return " ".join(text.replace("|", "\\|").split())


def text_fence(text: str) -> str:
    longest = max((len(match.group()) for match in re.finditer(r"`+", text)), default=0)
    fence = "`" * max(3, longest + 1)
    return f"{fence}text\n{text}\n{fence}"


def generate(requirement_paths: list[Path]):
    installed, requested, roots, parents, issues, skipped = dependency_graph(requirement_paths)
    records = []
    for name in sorted(requested):
        dist = installed[name]
        declared, notes, files = license_evidence(dist)
        for note in notes:
            if note.startswith("UNRESOLVED") or note.startswith("No license declaration") or "unavailable" in note or "exceeds" in note:
                issues.add(f"{name}: {note}")
        urls = dist.metadata.get_all("Project-URL") or []
        homepage = dist.metadata.get("Home-page")
        if homepage:
            urls.append(f"Homepage, {homepage}")
        records.append((name, dist, declared, notes, files, sorted(set(urls))))

    lines = [
        "# Python third-party notices", "",
        "Generated from the installed distributions reachable from both Python requirements files.",
        "This is an artifact and license-evidence inventory, not a legal permission decision, executed DPA, vulnerability certification or production deployment record.", "",
        f"Interpreter: {platform.python_implementation()} {platform.python_version()}. Platform: {sys.platform} / {platform.machine()}.",
        f"Runtime distributions: {len(records)}. Direct roots: {len(roots)}. Unresolved evidence/graph issues: {len(issues)}.",
        "Audit utilities such as pip-audit, packaging and their unrelated dependencies are excluded unless they are themselves reachable from an Atlas runtime root.",
        "Environment markers and requested extras (including uvicorn[standard]) are evaluated for this interpreter. Inactive platform, Python-version and extra branches are not certified by this inventory.", "",
        "## Reproduce", "",
        "Install the runtime requirements in an isolated environment. Then run:", "",
        "```text",
        "python scripts/audit-python-licenses.py --write",
        "python scripts/audit-python-licenses.py --check",
        "python -m pip_audit -r tysu-atlas-service/requirements.txt --format=json --output atlas-audit.json",
        "```", "",
        "The checker compares the inventory with installed artifacts and fails on drift or unresolved evidence. It does not query a vulnerability database; run pip-audit separately.",
        "Use the actual deployment interpreter/platform to regenerate and review its inventory before release. The optional generated constraints file has explicit host/Python markers and is only a snapshot for the audited environment; it is not a Linux deployment lock or a hash-verified package lock.", "",
        "## Declared licenses", "",
        "License expressions below are distribution declarations. Preserve the full notices that follow. Review legacy declarations, combined-license choices, bundled native-library notices and certificate-data obligations before redistribution.", "",
        "This inventory enumerates Python distributions, not every native library or Rust crate embedded in their wheels. Pillow, cryptography, cffi, pydantic-core, zstandard and other native wheels may bundle additional components. Their upstream binary build and notice obligations require a separate release review; packaged metadata alone does not settle that review.", "",
        "| Distribution | Version | Scope | Declared license | Evidence files |",
        "| --- | --- | --- | --- | --- |",
    ]
    for name, dist, declared, notes, files, urls in records:
        lines.append(f"| {name} | {dist.version} | {'direct' if name in roots else 'transitive'} | {cell(declared)} | {len(files)} |")
    lines += ["", "## Review status", ""]
    lines.extend([f"- {issue}" for issue in sorted(issues)] or ["No missing license declarations, packaged notice texts, installed runtime dependencies or requirement-version conflicts were found in this environment. This does not establish that every use is permitted."])
    lines += ["", "## Installed license and notice texts", ""]
    for name, dist, declared, notes, files, urls in records:
        lines += [f"### {name} {dist.version}", "", f"Declared license: {cell(declared)}.", f"Required by: {', '.join(sorted(parents[name]))}."]
        if requested[name]:
            lines.append(f"Requested extras: {', '.join(sorted(requested[name]))}.")
        for url in urls:
            lines.append(f"Project metadata: {url}")
        for note in notes:
            lines.append(f"Review note: {note}.")
        for relative, digest, content in files:
            lines += ["", f"File: `{relative}`", f"SHA-256: `{digest}`", "", text_fence(content)]
        lines.append("")
    lines += ["## Inactive dependency declarations", "", "These markers/extras did not add packages in the recorded environment. A different deployment platform or enabled extra may change the runtime dependency set.", ""]
    lines += [f"- `{item}`" for item in sorted(skipped)]
    return "\n".join(lines).rstrip() + "\n", records, issues


def constraints(records) -> str:
    marker = f'sys_platform == "{sys.platform}" and python_version == "{sys.version_info.major}.{sys.version_info.minor}" and platform_machine == "{platform.machine()}"'
    lines = [
        "# Optional installed-version snapshot for the audited interpreter only.",
        "# Not a cross-platform deployment lock; no hashes; inactive branches remain unresolved.",
        "# Do not include automatically from production requirements.",
        "# Regenerate/review on the actual deployment OS and Python version.",
    ]
    lines.extend(f"{name}=={dist.version} ; {marker}" for name, dist, *_ in records)
    return "\n".join(lines) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    parser.add_argument("--requirements", action="append", type=Path)
    parser.add_argument("--output", type=Path, default=ROOT / "PYTHON_THIRD_PARTY_NOTICES.md")
    parser.add_argument("--constraints-output", type=Path)
    args = parser.parse_args()
    try:
        document, records, issues = generate(args.requirements or list(DEFAULT_REQUIREMENTS))
    except (OSError, ValueError) as error:
        print(f"Inventory failed: {error}", file=sys.stderr)
        return 1
    artifacts = [(args.output, document)]
    if args.constraints_output:
        artifacts.append((args.constraints_output, constraints(records)))
    drift = False
    for path, content in artifacts:
        if args.write:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content, encoding="utf-8", newline="\n")
        elif not path.exists() or path.read_text(encoding="utf-8") != content:
            print(f"Inventory drift: {path.name}", file=sys.stderr)
            drift = True
    print(f"Runtime distributions: {len(records)}; unresolved evidence/graph issues: {len(issues)}; drift: {drift}")
    for issue in sorted(issues):
        print(f"REVIEW: {issue}", file=sys.stderr)
    return 1 if drift or issues else 0


if __name__ == "__main__":
    raise SystemExit(main())
