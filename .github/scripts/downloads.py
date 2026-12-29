#!/usr/bin/env python3
"""Counts the installs of the catalog's elements, with what GitHub counts: the downloads of a release's files.

    downloads.py releases   a release for the newest version of each element that has none, its address in the catalog
    downloads.py stats      stats.json: the downloads, and the days each element came and last changed

Archives are served from packages/, where nothing is counted. Ampify 2.0.0 and later take the release's copy (`counted`
in catalog-1.5.json) when a person installs an element, and only then. Both commands go through `gh`, signed in by
GH_TOKEN. Standard library only.
"""

import argparse
import datetime
import hashlib
import json
import os
import re
import subprocess
import sys
import time

from catalog_ci import CATALOG, version_key

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
REPOSITORY = "Shirowwww/ampify-catalog"
STATS = "stats.json"
ARCHIVE = re.compile(r"([a-z0-9][a-z0-9-]*)-(\d+\.\d+\.\d+)\.zip")

# A release takes three requests that create content, and GitHub allows 80 of them a minute.
PAUSE_SECONDS = 3


def gh(*arguments):
    return subprocess.run(["gh", *arguments], check=True, stdout=subprocess.PIPE, encoding="utf-8").stdout


def published_archives():
    """{file name: downloads} of every zip of the published releases that carry its name as their tag."""
    lines = gh("api", "--paginate", f"repos/{REPOSITORY}/releases?per_page=100", "--jq",
               ".[] | select(.draft | not) | {tag: .tag_name, assets: [.assets[] | {name, download_count}]}")
    return {asset["name"]: asset["download_count"]
            for release in map(json.loads, lines.splitlines())
            for asset in release["assets"] if asset["name"] == release["tag"] + ".zip"}


def read_catalog():
    with open(os.path.join(ROOT, CATALOG), encoding="utf-8") as handle:
        return json.load(handle)


def write_json(name, document):
    path = os.path.join(ROOT, name)
    with open(path + ".new", "w", encoding="utf-8", newline="\n") as handle:
        json.dump(document, handle, ensure_ascii=False, indent=2)
        handle.write("\n")
    os.replace(path + ".new", path)


def newest_version(entry):
    """The entry itself, or the highest item of its `newer` list."""
    return max([entry] + entry.get("newer", []), key=lambda item: version_key(item["version"]))


def create_release(item, tag):
    archive = os.path.join(ROOT, "packages", tag + ".zip")
    with open(archive, "rb") as handle:
        if hashlib.sha256(handle.read()).hexdigest() != item["sha256"]:
            raise ValueError(f"packages/{tag}.zip is not the archive of the catalog")
    # Never "Latest": that one stays with the sing-model releases.
    gh("release", "create", tag, archive, "--repo", REPOSITORY, "--latest=false", "--title",
       f"{item['name']} {item['version']}", "--notes",
       "The archive the Marketplace of Ampify installs. Get it from there, or with "
       f"`ampify install {item['id']}`.")
    time.sleep(PAUSE_SECONDS)


def releases(_args):
    """Stops at the first failure and keeps what was done: the next run goes on from there, and an element without
    `counted` installs from its `url` all the same."""
    catalog = read_catalog()
    waiting = [item for item in map(newest_version, catalog["extensions"]) if "counted" not in item]
    published = published_archives() if waiting else {}
    failed = False
    for item in waiting:
        tag = f"{item['id']}-{item['version']}"
        try:
            if tag + ".zip" not in published:
                create_release(item, tag)
        except (OSError, ValueError, subprocess.CalledProcessError) as error:
            print(f"{tag}: no release: {error}", file=sys.stderr)
            failed = True
            break
        item["counted"] = f"https://github.com/{REPOSITORY}/releases/download/{tag}/{tag}.zip"
        print(f"{tag}: counted")
    if waiting:
        write_json(CATALOG, catalog)
    return 1 if failed else 0


def archive_days():
    """{(id, version): the day its archive first came, in UTC}, from the history of packages/."""
    log = subprocess.run(["git", "-C", ROOT, "log", "--reverse", "--no-renames", "--diff-filter=A", "--name-only",
                          "--format=@%ct", "--", "packages"], check=True, stdout=subprocess.PIPE, encoding="utf-8").stdout
    days, day = {}, ""
    for line in log.splitlines():
        if line.startswith("@"):
            day = datetime.datetime.fromtimestamp(int(line[1:]), datetime.timezone.utc).strftime("%Y-%m-%d")
        elif match := ARCHIVE.fullmatch(line.removeprefix("packages/")):
            days.setdefault(match.groups(), day)
    return days


def element_stats(entry, days, archives):
    identifier = entry["id"]
    item = {}
    counts = [count for name, count in archives.items() if ARCHIVE.fullmatch(name)[1] == identifier]
    if counts:
        item["downloads"] = sum(counts)
    came = [day for (name, _version), day in days.items() if name == identifier]
    if came:
        item["added"] = min(came)
    updated = days.get((identifier, newest_version(entry)["version"]))
    if updated:
        item["updated"] = updated
    return item


def stats(_args):
    days = archive_days()
    archives = {name: count for name, count in published_archives().items() if ARCHIVE.fullmatch(name)}
    entries = sorted(read_catalog()["extensions"], key=lambda entry: entry["id"])
    write_json(STATS, {"statsFormat": 1, "elements": {entry["id"]: element_stats(entry, days, archives) for entry in entries}})
    return 0


def main(argv=None):
    parser = argparse.ArgumentParser(description="Counts the installs of the catalog's elements.")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("releases").set_defaults(run=releases)
    commands.add_parser("stats").set_defaults(run=stats)
    args = parser.parse_args(argv)
    return args.run(args)


if __name__ == "__main__":
    sys.exit(main())
