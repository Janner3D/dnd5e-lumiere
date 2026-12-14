import { describe, it, expect } from "vitest";
import { ETHEREAL_DEFAULTS, clamp01, haloSize, rgbOf } from "../module/scripts/core/ethereal.mjs";

describe("plan Éthéré : la vue depuis l'Éthéré", () => {
  it("couleurs « #rrggbb » en 0–1, une couleur illisible prend le défaut", () => {
    expect(rgbOf("#ff8000")).toEqual([1, 128 / 255, 0]);
    expect(rgbOf("00ff00")).toEqual([0, 1, 0]);
    expect(rgbOf("pas une couleur")).toEqual(rgbOf(ETHEREAL_DEFAULTS.tint));
  });

  it("le halo suit le plus grand côté du token", () => {
    expect(haloSize(100, 50, 1.5)).toBe(150);
    expect(haloSize(-80, 40, 1)).toBe(80);
  });

  it("valeurs bornées entre 0 et 1, défaut si illisible", () => {
    expect(clamp01(2, 0.5)).toBe(1);
    expect(clamp01(-1, 0.5)).toBe(0);
    expect(clamp01("x", 0.5)).toBe(0.5);
  });
});

it("yields the grayscale view to Core unless Lumière can render and detaches in theater mode", { timeout: 20000 }, async () => {
  const handlers = new Map();
  const viewer = { document: { actor: { statuses: new Set(["ethereal"]) } }, isOwner: true };
  let theater = false;
  const api = { active: true, theater: { active: () => theater }, ethereal: { enabled: () => true, is: () => true } };
  const keys = ["game", "canvas", "Hooks", "PIXI"];
  const saved = keys.map(k => globalThis[k]);
  try {
    globalThis.game = { user: { isGM: false }, settings: { get: () => true }, modules: new Map([["dnd5e-combat", { active: true, api }]]) };
    globalThis.canvas = { ready: true, tokens: { controlled: [viewer] }, app: { renderer: {}, ticker: { add() {}, remove() {} } } };
    globalThis.PIXI = { Filter: class { uniforms = {}; } };
    globalThis.Hooks = { on: (k, fn) => handlers.set(k, fn) };
    const { registerEtherealView } = await import("../module/scripts/canvas/ethereal-view.mjs");
    registerEtherealView();
    const claim = handlers.get("dnd5e-combat.etherealView");
    expect(claim({ active: true })).toBeUndefined();
    canvas.environment = {};
    expect(claim({ active: true })).toBe(false);
    expect(canvas.environment.filters).toHaveLength(1);
    theater = true;
    handlers.get("dnd5e-combat.theater")(true);
    expect(canvas.environment.filters).toBeNull();
    expect(claim({ active: true })).toBeUndefined();
    handlers.get("canvasTearDown")();
  } finally {
    keys.forEach((k, i) => { if ( saved[i] === undefined ) delete globalThis[k]; else globalThis[k] = saved[i]; });
  }
});
