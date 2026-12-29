"""Tests of downloads.py, with a made-up `gh`: nothing here reaches GitHub.

    python3 -m unittest discover -s .github/scripts -v
"""

import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest import mock

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import downloads  # noqa: E402

DOWNLOAD = "https://github.com/Shirowwww/ampify-catalog/releases/download"


class DownloadsTests(unittest.TestCase):
    def setUp(self):
        self.root = tempfile.mkdtemp(prefix="catalog-downloads-")
        self.addCleanup(shutil.rmtree, self.root, True)
        os.makedirs(os.path.join(self.root, "packages"))
        self.published = []  # what the releases API lists: (tag, asset, downloads)
        self.refused = ""    # a tag whose release fails
        self.created = []
        for name, value in (("ROOT", self.root), ("gh", self.gh), ("PAUSE_SECONDS", 0)):
            patch = mock.patch.object(downloads, name, value)
            patch.start()
            self.addCleanup(patch.stop)

    def gh(self, *arguments):
        if arguments[0] == "api":
            return "".join(json.dumps({"tag": tag, "assets": [{"name": asset, "download_count": count}]}) + "\n"
                           for tag, asset, count in self.published)
        self.assertEqual(arguments[:2], ("release", "create"))
        self.assertIn("--latest=false", arguments)
        if arguments[2] == self.refused:
            raise subprocess.CalledProcessError(1, "gh")
        self.created.append(arguments[2])
        self.assertTrue(os.path.isfile(arguments[3]))
        return ""

    def archive(self, name, version):
        content = f"{name} {version}".encode()
        with open(os.path.join(self.root, "packages", f"{name}-{version}.zip"), "wb") as handle:
            handle.write(content)
        return {"id": name, "name": name.title(), "version": version, "sha256": hashlib.sha256(content).hexdigest()}

    def write_catalog(self, *entries):
        downloads.write_json(downloads.CATALOG, {"catalogVersion": 1, "extensions": list(entries)})

    def entries(self):
        return {entry["id"]: entry for entry in downloads.read_catalog()["extensions"]}

    def read_stats(self):
        self.assertEqual(downloads.main(["stats"]), 0)
        with open(os.path.join(self.root, "stats.json"), encoding="utf-8") as handle:
            return json.load(handle)

    def test_the_newest_version_of_each_element_gets_its_release_once(self):
        demo = {**self.archive("demo", "1.0.0"), "newer": [self.archive("demo", "1.9.0"), self.archive("demo", "1.10.0")]}
        self.write_catalog(demo, self.archive("night", "2.0.0"))
        self.assertEqual(downloads.main(["releases"]), 0)
        self.assertEqual(self.created, ["demo-1.10.0", "night-2.0.0"])
        entries = self.entries()
        self.assertEqual(entries["night"]["counted"], f"{DOWNLOAD}/night-2.0.0/night-2.0.0.zip")
        self.assertEqual(["counted" in item for item in [entries["demo"], *entries["demo"]["newer"]]], [False, False, True])
        self.assertEqual(downloads.main(["releases"]), 0)
        self.assertEqual(len(self.created), 2, "a second run has nothing to do")

    def test_a_release_already_there_is_only_written_in_the_catalog(self):
        self.write_catalog(self.archive("demo", "1.0.0"))
        self.published = [("demo-1.0.0", "demo-1.0.0.zip", 4)]
        self.assertEqual(downloads.main(["releases"]), 0)
        self.assertEqual(self.created, [])
        self.assertIn("counted", self.entries()["demo"])

    def test_a_failure_keeps_what_was_done_before_it(self):
        self.write_catalog(self.archive("demo", "1.0.0"), self.archive("night", "1.0.0"))
        self.refused = "night-1.0.0"
        self.assertEqual(downloads.main(["releases"]), 1)
        self.assertEqual(["counted" in self.entries()[name] for name in ("demo", "night")], [True, False])

    def test_an_archive_that_is_not_the_catalogs_gets_no_release(self):
        self.write_catalog({**self.archive("demo", "1.0.0"), "sha256": "0" * 64})
        self.assertEqual(downloads.main(["releases"]), 1)
        self.assertEqual(self.created, [])

    def commit(self, day):
        moment = f"{day}T12:00:00+00:00"
        identity = {f"GIT_{who}_{what}": value for who in ("AUTHOR", "COMMITTER")
                    for what, value in (("NAME", "Test"), ("EMAIL", "test@example.com"), ("DATE", moment))}
        for command in (["add", "-A"], ["commit", "-q", "-m", "test"]):
            subprocess.run(["git", "-C", self.root, *command], check=True, env={**os.environ, **identity})

    def test_stats_add_up_every_version_and_date_the_first_and_the_newest(self):
        subprocess.run(["git", "init", "-q", self.root], check=True)
        self.archive("demo", "1.0.0")
        self.commit("2026-11-01")
        os.remove(os.path.join(self.root, "packages", "demo-1.0.0.zip"))
        newest = self.archive("demo", "1.1.0")
        self.commit("2026-12-01")
        self.write_catalog(newest, self.archive("demo-two", "1.0.0"))
        self.published = [("demo-1.0.0", "demo-1.0.0.zip", 4), ("demo-1.1.0", "demo-1.1.0.zip", 3),
                          ("sing-model-2", "model.onnx", 80), ("other", "demo-9.0.0.zip", 50)]
        self.commit("2026-12-05")
        self.assertEqual(self.read_stats(), {"statsFormat": 1, "elements": {
            "demo": {"downloads": 7, "added": "2026-11-01", "updated": "2026-12-01"},
            "demo-two": {"added": "2026-12-05", "updated": "2026-12-05"}}})


if __name__ == "__main__":
    unittest.main()
