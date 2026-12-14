import assert from "node:assert/strict";
import test from "node:test";
import { assertRowsOwned } from "./account-guard.ts";

test("rows for the session user pass", () => {
  const rows = assertRowsOwned([{ user_id: "user-a", id: "1" }], "user-a");
  assert.equal(rows.length, 1);
});

test("a row owned by someone else is rejected", () => {
  assert.throws(() => assertRowsOwned([{ user_id: "user-b", id: "1" }], "user-a"), /Not allowed/);
});

test("a mixed result is rejected even if the first row matches", () => {
  assert.throws(
    () =>
      assertRowsOwned(
        [
          { user_id: "user-a", id: "1" },
          { user_id: "user-b", id: "2" },
        ],
        "user-a",
      ),
    /Not allowed/,
  );
});
