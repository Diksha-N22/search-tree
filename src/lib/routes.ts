import type { AlgorithmId } from "./types";
import { ALGORITHM_IDS } from "./algorithms/core";

export type Route =
  | { name: "home" }
  | { name: "algo"; id: AlgorithmId }
  | { name: "compare" }
  | { name: "graph" }
  | { name: "learn"; id: AlgorithmId | null }
  | { name: "guide" }
  | { name: "notfound" };

function isAlgo(x: string | undefined): x is AlgorithmId {
  return !!x && (ALGORITHM_IDS as string[]).includes(x);
}

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, "").replace(/\/+$/, "") || "/";
  const parts = path.split("/").filter(Boolean);
  if (parts.length === 0) return { name: "home" };
  switch (parts[0]) {
    case "algo":
      return isAlgo(parts[1]) ? { name: "algo", id: parts[1] } : { name: "notfound" };
    case "compare":
      return { name: "compare" };
    case "graph":
      return { name: "graph" };
    case "learn":
      return { name: "learn", id: isAlgo(parts[1]) ? parts[1] : null };
    case "guide":
      return { name: "guide" };
    default:
      return { name: "notfound" };
  }
}

export function hrefFor(route: Route): string {
  switch (route.name) {
    case "home":
      return "#/";
    case "algo":
      return `#/algo/${route.id}`;
    case "compare":
      return "#/compare";
    case "graph":
      return "#/graph";
    case "learn":
      return route.id ? `#/learn/${route.id}` : "#/learn";
    case "guide":
      return "#/guide";
    default:
      return "#/";
  }
}

export function navigate(route: Route): void {
  window.location.hash = hrefFor(route);
}
