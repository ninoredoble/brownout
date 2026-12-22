// What the page needs from whatever is drawing the island (three.js, or the flat fallback).
import type { NodeId, PlaceId } from './city.ts';
import type { LineView } from './scene/cables.ts';

export interface Point {
  x: number;
  y: number;
}

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface Frame {
  dt: number;
  time: number;
  hour: number;
  lit: Record<PlaceId, number>;
  /** One per line, in LINES order. */
  lines: LineView[];
  diesel: number;
  allLit: boolean;
  /** No ambient motion (paused screenshot or reduced motion). */
  still: boolean;
  /** Jump straight to the end of any transition. */
  snap: boolean;
}

export interface View {
  resize(w: number, h: number): void;
  frameTo(insets: Insets, snap: boolean): void;
  setTurn(degrees: number): void;
  /** `back` moves the point north of the node. */
  node(id: NodeId, height: number, back?: number): Point;
  line(id: string, t: number): Point;
  burst(lineId: string): void;
  jolt(): void;
  frame(f: Frame): { sky: string; ink: string };
  stats(): { calls: number; triangles: number };
  dispose(): void;
}
