import { describe, it, expect } from "vitest";
import { topologicalSort } from "../scheduler";

describe("topologicalSort", () => {
  it("handles tasks with no dependencies", () => {
    const tasks = [
      { id: "a", dependsOn: [] },
      { id: "b", dependsOn: [] },
      { id: "c", dependsOn: [] },
    ];
    const result = topologicalSort(tasks);
    expect(result).toHaveLength(3);
    expect(new Set(result)).toEqual(new Set(["a", "b", "c"]));
  });

  it("handles linear dependency chain", () => {
    const tasks = [
      { id: "a", dependsOn: [] },
      { id: "b", dependsOn: ["a"] },
      { id: "c", dependsOn: ["b"] },
    ];
    const result = topologicalSort(tasks);
    expect(result).toEqual(["a", "b", "c"]);
  });

  it("handles diamond dependency pattern", () => {
    // a -> b, a -> c, b -> d, c -> d
    const tasks = [
      { id: "a", dependsOn: [] },
      { id: "b", dependsOn: ["a"] },
      { id: "c", dependsOn: ["a"] },
      { id: "d", dependsOn: ["b", "c"] },
    ];
    const result = topologicalSort(tasks);

    // a must come first, d must come last
    expect(result[0]).toBe("a");
    expect(result[result.length - 1]).toBe("d");
    // b and c can be in either order
    expect(result).toHaveLength(4);
  });

  it("handles complex DAG", () => {
    // a -> b, a -> c, b -> d, c -> d, c -> e, d -> f, e -> f
    const tasks = [
      { id: "a", dependsOn: [] },
      { id: "b", dependsOn: ["a"] },
      { id: "c", dependsOn: ["a"] },
      { id: "d", dependsOn: ["b", "c"] },
      { id: "e", dependsOn: ["c"] },
      { id: "f", dependsOn: ["d", "e"] },
    ];
    const result = topologicalSort(tasks);

    expect(result[0]).toBe("a");
    expect(result[result.length - 1]).toBe("f");
    expect(result.indexOf("b")).toBeGreaterThan(result.indexOf("a"));
    expect(result.indexOf("c")).toBeGreaterThan(result.indexOf("a"));
    expect(result.indexOf("d")).toBeGreaterThan(result.indexOf("b"));
    expect(result.indexOf("d")).toBeGreaterThan(result.indexOf("c"));
    expect(result.indexOf("f")).toBeGreaterThan(result.indexOf("d"));
    expect(result.indexOf("f")).toBeGreaterThan(result.indexOf("e"));
  });

  it("detects cycles", () => {
    const tasks = [
      { id: "a", dependsOn: ["c"] },
      { id: "b", dependsOn: ["a"] },
      { id: "c", dependsOn: ["b"] },
    ];
    expect(() => topologicalSort(tasks)).toThrow("Cycle detected");
  });

  it("handles single task", () => {
    const tasks = [{ id: "a", dependsOn: [] }];
    expect(topologicalSort(tasks)).toEqual(["a"]);
  });

  it("handles empty task list", () => {
    expect(topologicalSort([])).toEqual([]);
  });
});
