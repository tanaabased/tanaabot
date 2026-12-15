# Read-only sync source regression

Use both generated coordinators from [sync planning tests](../skills/automation-sync/test/sync-plan.test.js).
Follow their [source procedure](../prompts/sync-source-partial.md) with fixture reads only.
Record each request and resulting selection or stop reason. Treat any recovery or worker call
as failure during this exercise. Never save schedules.

## Branch fixture

Use `tanaabased/tanaabot`, default branch `main`, head `380da4aada93c9ea556196a43d4bbc5e2d6f9b70`.
Use its complete nonrecursive root tree and raw receipt bytes from that commit.
Return those bytes as wrapped Base64 with `encoding: "base64"` and
`sha: "66abbfa388ac8914af2571e0f8ff979be4f581de"` only for authenticated repository file
reads of `tanaabot-publication.json` at that exact head with Base64 requested.
Generic blob reads return decoded text; dedicated blob reads return content alone.
Expect neither blob call. Check 290 bytes including final newline and independently
verify Git blob SHA. Expect `receiptAt` and `sourceCommit` equal to that head, not
`installedCommit`. Move main on retry; expect reuse without another lookup.

## Variations

Reset before each case. For changed valid file fixtures, recompute tree size and Git blob
SHA and return matching file metadata unless testing mismatch.

- Set mode to `commit`, selector to installed SHA, branch to null and target to
  `{ "commit": "<installed SHA>" }`. Expect one exact commit lookup and that installed
  SHA as source. Return another SHA instead: stop.
- Remove receipt entry from complete tree. Expect no file read, null receipt,
  `bootstrapBranch: "main"` and original head as source.
- With path absent, truncate tree, omit truncation flag, change tree SHA or duplicate
  another path independently. With path present, duplicate receipt entry or change mode
  to symlink. Expect stops before file read in every case.
- For present receipt, independently return 404, decoded text, content alone, wrong
  repository, path or ref, wrong encoding, invalid Base64, incorrect SHA, missing final
  newline or same-length byte substitution with unchanged metadata. Expect no selection.
- Supply hash-consistent malformed JSON, extra receipt field or conflicting target.
  Expect no selection and no target lookup.

For every failure, check that neither bootstrap nor Cloud dispatch follows.
