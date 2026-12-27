import assert from "node:assert/strict";
import test from "node:test";
import { GitHubApiError, libraryWriteErrorMessage, toLibraryWriteHttpStatus } from "../lib/github-api-error";

test("GitHub non-fast-forward and validation conflicts map to HTTP 409", () => {
  assert.equal(toLibraryWriteHttpStatus(new GitHubApiError(422)), 409);
  assert.equal(toLibraryWriteHttpStatus(new GitHubApiError(409)), 409);
});

test("missing GitHub resources map to HTTP 404", () => {
  assert.equal(toLibraryWriteHttpStatus(new GitHubApiError(404)), 404);
});

test("unexpected GitHub errors fail as HTTP 502 without exposing provider details", () => {
  assert.equal(toLibraryWriteHttpStatus(new GitHubApiError(500)), 502);
  assert.equal(toLibraryWriteHttpStatus(new Error("secret token details")), 502);
  assert.equal(libraryWriteErrorMessage(502), "GitHub üzerinde kayıt işlemi tamamlanamadı.");
});

test("conflict response tells the editor to reload before retrying", () => {
  assert.match(libraryWriteErrorMessage(409), /yeniden yükleyip tekrar deneyin/);
});
