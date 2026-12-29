const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const warnings = [];
const context = vm.createContext({
  console: {
    log() {},
    warn(message) {
      warnings.push(message);
    }
  },
  document: {
    getElementById() {
      return { style: {} };
    }
  }
});

vm.runInContext(
  fs.readFileSync(path.join(__dirname, "..", "CogInventory.js"), "utf8"),
  context
);

const getCogIcon = vm.runInContext("getCogIcon", context);

test("keeps existing cog icon mappings", () => {
  assert.equal(getCogIcon("Cog0A00", {}).path, "icons/cogs/Cog_Nooby.png");
  assert.equal(getCogIcon("CogZA00", {}).path, "icons/cogs/Yin_Top_Left_Cog.png");
  assert.equal(getCogIcon("CogY", {}).path, "icons/cogs/Yang_Cog.png");
  assert.equal(getCogIcon("Blank", {}).type, "blank");
});

test("loads cog data with World 7 icon identifiers", () => {
  const inventory = vm.runInContext("new CogInventory()", context);
  inventory.load({
    GemItemsPurchased: JSON.stringify(Array(119).fill(0)),
    CogM: JSON.stringify({
      0: { a: 42, b: 0, c: 0, d: 7 },
      1: { a: 0, b: 0, c: 0, d: 0 }
    }),
    CogO: JSON.stringify(["CogCry0", "CogSm_0"]),
    FlagP: "[]",
    FlagU: JSON.stringify(Array(96).fill(-11))
  });

  assert.equal(inventory.cogs[0].icon.path, "icons/cogs/Cog_Decent.png");
  assert.equal(inventory.cogs[1].icon.path, "icons/cogs/Cog_Decent.png");
  assert.equal(inventory.score.buildRate, 42);
  assert.equal(inventory.score.expBonus, 7);
  assert.equal(warnings.length, 2);
});
