import test from "node:test";
import assert from "node:assert/strict";
import { inCanada } from "./canada";
import { forecastUrl } from "./forecast";

const CANADA: [string, number, number][] = [
  ["Canmore Nordic Centre", 51.0887, -115.3893],
  ["Black Jack, Rossland", 49.14529, -117.83198],
  ["Silver Star", 50.3688, -119.04886],
  ["Whistler Olympic Park", 50.137, -123.119],
  ["Mount Washington, Vancouver Island", 49.743, -125.298],
  ["Whitehorse", 60.713, -135.075],
  ["Thunder Bay", 48.38, -89.25],
  ["Hardwood, Barrie", 44.52, -79.59],
  ["Windsor, Ontario", 42.28, -83.0],
  ["Gatineau Park", 45.5, -75.85],
  ["Mont-Sainte-Anne", 47.08, -70.93],
  ["Fredericton", 45.95, -66.64],
  ["St. John's", 47.56, -52.71],
];
const ELSEWHERE: [string, number, number][] = [
  ["Methow Valley", 48.477, -120.187],
  ["Bozeman", 45.68, -111.04],
  ["Duluth", 46.79, -92.1],
  ["Traverse City", 44.76, -85.62],
  ["Detroit suburbs", 42.6, -83.4],
  ["Burlington, Vermont", 44.48, -73.21],
  ["Craftsbury", 44.68, -72.36],
  ["Lake Placid", 44.28, -73.98],
  ["Fort Kent, Maine", 47.2, -68.6],
  ["Anchorage", 61.2, -149.9],
  ["Juneau", 58.3, -134.6],
  ["Oslo", 59.98, 10.67],
];

test("places in Canada are told from places elsewhere", () => {
  for (const [name, lat, lon] of CANADA) assert.equal(inCanada(lat, lon), true, name);
  for (const [name, lat, lon] of ELSEWHERE) assert.equal(inCanada(lat, lon), false, name);
});

test("a Canadian venue asks for Canada's model, and any other leaves the choice to Open-Meteo", () => {
  const model = (latitude: number, longitude: number) => new URL(forecastUrl({ latitude, longitude, elevation_m: 1400 })).searchParams.get("models");
  assert.equal(model(51.0887, -115.3893), "gem_seamless");
  assert.equal(model(48.477, -120.187), null);
  assert.equal(model(59.98, 10.67), null);
});
