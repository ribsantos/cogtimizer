const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function createInventory(cogValues = [{ key: 0, initialKey: 0, buildRate: 1 }, { key: 1, initialKey: 1, buildRate: 10 }]) {
  const inventory = {
    flagPose: [],
    availableSlotKeys: [0],
    cogs: Object.fromEntries(cogValues.map(value => [value.key, {
      ...value,
      fixed: false,
      position() {
        return { location: "board" };
      }
    }])),
    get cogKeys() {
      return Object.keys(this.cogs);
    },
    get(key) {
      return this.cogs[key];
    },
    get score() {
      return { buildRate: this.cogs[0].buildRate, expBonus: 0, flaggy: 0, expBoost: 0, flagBoost: 0 };
    },
    clone() {
      return createInventory(Object.values(this.cogs).map(({ key, initialKey, buildRate }) => ({ key, initialKey, buildRate })));
    },
    move(position1, position2) {
      const cog = this.cogs[position1];
      this.cogs[position1] = this.cogs[position2];
      this.cogs[position2] = cog;
      if (this.cogs[position1]) this.cogs[position1].key = Number(position1);
      if (this.cogs[position2]) this.cogs[position2].key = Number(position2);
    }
  };
  return inventory;
}

test("returns the best state found during a local optimization", async () => {
  let now = 0;
  class FakeDate extends Date {
    static now() {
      return now++;
    }
  }
  const math = Object.create(Math);
  math.random = () => 0.9;
  const context = vm.createContext({
    console: { log() {} },
    Date: FakeDate,
    Math: math,
    setTimeout(callback) {
      callback();
    }
  });
  vm.runInContext(
    fs.readFileSync(path.join(__dirname, "..", "Solver.js"), "utf8"),
    context
  );

  const solver = vm.runInContext("new Solver({ buildRate: 1, expBonus: 0, flaggy: 0 })", context);
  const result = await solver.solve(createInventory(), 100);

  assert.equal(result.score.buildRate, 10);
  assert.equal(result.cogs[0].buildRate, 10);
});
