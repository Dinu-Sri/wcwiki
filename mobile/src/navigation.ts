import { Href } from "expo-router";

export function route(path: string): Href {
  return path as Href;
}
