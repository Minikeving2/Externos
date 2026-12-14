import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";

test("todas las copias de token.mjs son iguales", () => {
  const copias = readdirSync("lambdas").filter((d) => existsSync(`lambdas/${d}/token.mjs`))
    .map((d) => readFileSync(`lambdas/${d}/token.mjs`, "utf8"));
  assert.ok(copias.length >= 6);
  assert.equal(new Set(copias).size, 1);
});
