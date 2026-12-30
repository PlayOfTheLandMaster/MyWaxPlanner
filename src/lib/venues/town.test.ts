import assert from "node:assert/strict";
import { test } from "node:test";
import { pickTown, type TownHit } from "./town";

const hit = (name: string, admin1: string, country_code: string, country: string, population?: number, feature_code = "PPL"): TownHit => ({ name, admin1, country_code, country, population, feature_code, latitude: 1, longitude: 2, elevation: 300 });

test("the town typed is found, Canada's first and then the largest, and nothing is guessed at", () => {
  const london = [hit("London", "England", "GB", "United Kingdom", 9_000_000), hit("London", "Ontario", "CA", "Canada", 400_000), hit("London", "Ohio", "US", "United States", 10_000)];
  assert.equal(pickTown(london, "London")?.name, "London, Ontario");
  assert.equal(pickTown([london[0]], "london, england")?.name, "London, England, United Kingdom");
  const placid = [hit("Lake Placid", "Florida", "US", "United States", 2200), hit("Lake Placid", "New York", "US", "United States", 2465), hit("Lake Placid", "Alberta", "CA", "Canada", undefined, "LK")];
  assert.equal(pickTown(placid, "Lake Placid, NY")?.name, "Lake Placid, New York, United States", "a lake is not a town");
  assert.equal(pickTown([hit("Backyard Hill", "Texas", "US", "United States")], "Backyard"), null);
});

test("a province, state or country by itself is never a namesake town somewhere else", () => {
  assert.equal(pickTown([hit("Yukon", "Oklahoma", "US", "United States", 25_892)], "Yukon"), null);
  assert.equal(pickTown([hit("Norway", "Maine", "US", "United States", 5000)], "norway"), null);
  assert.equal(pickTown([hit("Yukon", "Oklahoma", "US", "United States", 25_892)], "Yukon, OK")?.name, "Yukon, Oklahoma, United States");
  assert.equal(pickTown([hit("Québec", "Quebec", "CA", "Canada", 531_902)], "Quebec")?.name, "Québec, Quebec");
  assert.equal(pickTown([hit("New York", "New York", "US", "United States", 8_000_000)], "New York")?.name, "New York, New York, United States");
});
