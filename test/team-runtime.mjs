import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createDomainStore, __resetDomainStoreCacheForTests } from "../lib/index.mjs";

for (const profile of [undefined, "local", "team", "prod", " TEAM "]) {
  test(`createDomainStore ignores Crew's profile ${JSON.stringify(profile)}`, () => {
    const root = mkdtempSync(join(tmpdir(), "ledger-profile-"));
    const previous = Object.fromEntries(["WICKED_RUNTIME", "WICKED_STORE_URL", "WICKED_QE_LEDGER_DIR"].map((key) => [key, process.env[key]]));
    let store;
    try {
      if (profile === undefined) delete process.env.WICKED_RUNTIME;
      else process.env.WICKED_RUNTIME = profile;
      process.env.WICKED_STORE_URL = "postgres://database.invalid/evidence?schema=estate_graph";
      process.env.WICKED_QE_LEDGER_DIR = root;
      store = createDomainStore(profile === "team" ? {} : { root });
      assert.equal(store.mode, "sqlite+json");
      const project = store.create("projects", { name: "profile-test" });
      assert.equal(store.get("projects", project.id).name, "profile-test");
      store.close();
      store = undefined;
      __resetDomainStoreCacheForTests();
      store = createDomainStore({ root });
      assert.equal(store.get("projects", project.id).name, "profile-test");
    } finally {
      try { store?.close(); } finally {
        __resetDomainStoreCacheForTests();
        for (const [key, value] of Object.entries(previous)) {
          if (value === undefined) delete process.env[key];
          else process.env[key] = value;
        }
        rmSync(root, { recursive: true, force: true });
      }
    }
  });
}
