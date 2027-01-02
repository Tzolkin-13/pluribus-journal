import assert from "node:assert/strict";
import test from "node:test";
import { getLibraryRef, githubContentsUrl, isSafeLibraryRecordPath } from "../lib/library-config";

test("Library ref defaults to main and accepts an explicit feature ref", () => {
  assert.equal(getLibraryRef(""), "main");
  assert.equal(getLibraryRef("feature/library-v2"), "feature/library-v2");
  assert.equal(getLibraryRef(" main "), "main");
});

test("Library ref rejects unsafe Git ref values", () => {
  for (const ref of ["../main", "feature/../main", "main?download=1", "feature\\branch", "-main", "feature//branch"]) {
    assert.throws(() => getLibraryRef(ref), /not a valid Git ref/);
  }
});

test("GitHub contents URL encodes the path and ref", () => {
  assert.equal(
    githubContentsUrl("library/research/test file.md", "feature/library-v2"),
    "https://api.github.com/repos/Tzolkin-13/pluribus-journal/contents/library/research/test%20file.md?ref=feature%2Flibrary-v2",
  );
});

test("record paths must remain inside the Library directory", () => {
  assert.equal(isSafeLibraryRecordPath("library/research/PJ-RES-0001.md"), true);
  assert.equal(isSafeLibraryRecordPath("../secrets.txt"), false);
  assert.equal(isSafeLibraryRecordPath("library/../secrets.txt"), false);
  assert.equal(isSafeLibraryRecordPath("app/admin/page.tsx"), false);
});
