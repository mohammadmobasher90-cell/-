import { MAP_EDGES, MAP_NODES, MapNode } from './AirportMap';
import { CustomTaxiwaySegment, RoutePreference, Vec2 } from './types';

function edgeKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export class TaxiwaySystem {
  private adjacency: Map<string, { nodeId: string; weight: number }[]> = new Map();
  private dynamicNodes: Map<string, MapNode> = new Map();
  private reservedEdges: Map<string, string> = new Map(); // edgeKey -> aircraftId
  public customSegments: CustomTaxiwaySegment[] = [];

  constructor() {
    this.rebuildBaseGraph();
  }

  private rebuildBaseGraph(): void {
    this.adjacency.clear();
    for (const key of Object.keys(MAP_NODES)) {
      this.adjacency.set(key, []);
    }
    for (const edge of MAP_EDGES) {
      this.adjacency.get(edge.from)?.push({ nodeId: edge.to, weight: edge.length });
      this.adjacency.get(edge.to)?.push({ nodeId: edge.from, weight: edge.length });
    }
  }

  public reset(): void {
    this.reservedEdges.clear();
    this.dynamicNodes.clear();
    this.customSegments = [];
    this.rebuildBaseGraph();
  }

  public clearDynamic(): void {
    this.dynamicNodes.clear();
    this.customSegments = [];
    this.rebuildBaseGraph();
  }

  public getNodePos(nodeId: string): Vec2 | null {
    if (MAP_NODES[nodeId]) return MAP_NODES[nodeId].pos;
    const dyn = this.dynamicNodes.get(nodeId);
    return dyn ? dyn.pos : null;
  }

  public getNodeEntries(): MapNode[] {
    return [...Object.values(MAP_NODES), ...Array.from(this.dynamicNodes.values())];
  }

  public registerDynamicNode(id: string, pos: Vec2, kind: MapNode['kind'] = 'taxi'): MapNode {
    const existing = this.dynamicNodes.get(id);
    if (existing) {
      existing.pos = { ...pos };
      return existing;
    }
    const node: MapNode = { id, pos: { ...pos }, kind };
    this.dynamicNodes.set(id, node);
    if (!this.adjacency.has(id)) this.adjacency.set(id, []);
    return node;
  }

  public registerDynamicEdge(fromId: string, toId: string): void {
    const a = this.getNodePos(fromId);
    const b = this.getNodePos(toId);
    if (!a || !b || fromId === toId) return;
    if (!this.adjacency.has(fromId)) this.adjacency.set(fromId, []);
    if (!this.adjacency.has(toId)) this.adjacency.set(toId, []);
    const weight = Math.hypot(b.x - a.x, b.y - a.y);
    const listA = this.adjacency.get(fromId)!;
    if (!listA.some((e) => e.nodeId === toId)) {
      listA.push({ nodeId: toId, weight });
    }
    const listB = this.adjacency.get(toId)!;
    if (!listB.some((e) => e.nodeId === fromId)) {
      listB.push({ nodeId: fromId, weight });
    }
  }

  public addCustomSegment(seg: CustomTaxiwaySegment): void {
    this.customSegments.push(seg);
    this.registerDynamicNode(seg.fromNodeId, seg.from, 'taxi');
    this.registerDynamicNode(seg.toNodeId, seg.to, seg.kind === 'hold' ? 'hold' : 'taxi');
    this.registerDynamicEdge(seg.fromNodeId, seg.toNodeId);
  }

  public findNearestNode(pos: Vec2, maxDist = Infinity): { node: MapNode; dist: number } | null {
    let best: MapNode | null = null;
    let bestDist = maxDist;
    for (const node of this.getNodeEntries()) {
      const d = Math.hypot(node.pos.x - pos.x, node.pos.y - pos.y);
      if (d < bestDist) {
        bestDist = d;
        best = node;
      }
    }
    return best ? { node: best, dist: bestDist } : null;
  }

  public loadCustomSegments(segments?: CustomTaxiwaySegment[]): void {
    if (!segments || segments.length === 0) return;
    for (const seg of segments) {
      this.addCustomSegment(seg);
    }
  }

  public getOccupiedEdgeCount(): number {
    return this.reservedEdges.size;
  }

  public getOccupiedEdgesSnapshot(): { key: string; from: Vec2; to: Vec2; aircraftId: string }[] {
    const out: { key: string; from: Vec2; to: Vec2; aircraftId: string }[] = [];
    for (const [k, acId] of this.reservedEdges.entries()) {
      const [a, b] = k.split('|');
      const pa = this.getNodePos(a);
      const pb = this.getNodePos(b);
      if (pa && pb) {
        out.push({ key: k, from: pa, to: pb, aircraftId: acId });
      }
    }
    return out;
  }

  public getNodeKind(nodeId: string): MapNode['kind'] | null {
    if (MAP_NODES[nodeId]) return MAP_NODES[nodeId].kind;
    const dyn = this.dynamicNodes.get(nodeId);
    return dyn ? dyn.kind : null;
  }

  public hasValidPath(startNodeId: string, endNodeId: string): boolean {
    if (startNodeId === endNodeId) return Boolean(this.getNodePos(startNodeId));
    return this.findPathNodes(startNodeId, endNodeId).length >= 2;
  }

  public findPathNodes(
    startNodeId: string,
    endNodeId: string,
    avoidEdges?: Set<string>
  ): string[] {
    if (startNodeId === endNodeId) return [startNodeId];
    const dist = new Map<string, number>();
    const prev = new Map<string, string>();
    const visited = new Set<string>();
    const queue: string[] = [startNodeId];
    dist.set(startNodeId, 0);

    while (queue.length > 0) {
      queue.sort((a, b) => (dist.get(a) ?? Infinity) - (dist.get(b) ?? Infinity));
      const curr = queue.shift()!;
      if (visited.has(curr)) continue;
      visited.add(curr);
      if (curr === endNodeId) break;

      const neighbors = this.adjacency.get(curr) ?? [];
      for (const n of neighbors) {
        if (visited.has(n.nodeId)) continue;
        const k = edgeKey(curr, n.nodeId);
        const occupiedPenalty = this.reservedEdges.has(k) ? 8.0 : 0;
        const avoidPenalty = avoidEdges?.has(k) ? 18.0 : 0;
        // Strongly penalize cutting through an active runway node when NOT starting/ending there
        const nodeKind = this.getNodeKind(n.nodeId);
        const isTransitRunway =
          nodeKind === 'runway' && n.nodeId !== endNodeId && curr !== startNodeId;
        const runwayPenalty = isTransitRunway ? 38.0 : 0;
        const nextDist =
          (dist.get(curr) ?? Infinity) + n.weight + occupiedPenalty + avoidPenalty + runwayPenalty;
        if (nextDist < (dist.get(n.nodeId) ?? Infinity)) {
          dist.set(n.nodeId, nextDist);
          prev.set(n.nodeId, curr);
          queue.push(n.nodeId);
        }
      }
    }

    // Never return a fake straight-line segment across buildings/runways when disconnected!
    if (!prev.has(endNodeId)) return [];
    const path: string[] = [];
    let cur: string | undefined = endNodeId;
    while (cur) {
      path.unshift(cur);
      cur = prev.get(cur);
    }
    return path;
  }

  public findPathWithPreference(
    startNodeId: string,
    endNodeId: string,
    preference: RoutePreference,
    northRwyUnlocked: boolean
  ): string[] {
    if (preference === 'east_exit' && endNodeId.startsWith('gate_')) {
      const via = startNodeId.startsWith('rwy1') ? 'twyA_6' : 'twyA_7';
      const first = this.findPathNodes(startNodeId, via);
      const second = this.findPathNodes(via, endNodeId);
      return [...first.slice(0, -1), ...second];
    }
    if (preference === 'north_rwy' && northRwyUnlocked) {
      const via = 'twyN_w';
      const first = this.findPathNodes(startNodeId, via);
      const second = this.findPathNodes(via, endNodeId);
      return [...first.slice(0, -1), ...second];
    }
    return this.findPathNodes(startNodeId, endNodeId);
  }

  public nodesToPositions(nodeIds: string[]): Vec2[] {
    return nodeIds
      .map((id) => this.getNodePos(id))
      .filter((p): p is Vec2 => Boolean(p))
      .map((p) => ({ ...p }));
  }

  public edgeKeyFor(a: string, b: string): string {
    return edgeKey(a, b);
  }

  public tryAcquireEdge(a: string, b: string, aircraftId: string): boolean {
    const k = edgeKey(a, b);
    const holder = this.reservedEdges.get(k);
    if (holder && holder !== aircraftId) return false;
    this.reservedEdges.set(k, aircraftId);
    return true;
  }

  public releaseSingleEdge(a: string, b: string, aircraftId: string): void {
    const k = edgeKey(a, b);
    if (this.reservedEdges.get(k) === aircraftId) {
      this.reservedEdges.delete(k);
    }
  }

  public releaseEdges(aircraftId: string, keys?: string[]): void {
    if (keys) {
      for (const k of keys) {
        if (this.reservedEdges.get(k) === aircraftId) {
          this.reservedEdges.delete(k);
        }
      }
      return;
    }
    for (const [k, v] of this.reservedEdges.entries()) {
      if (v === aircraftId) this.reservedEdges.delete(k);
    }
  }

  public getBlockingAircraftId(a: string, b: string, aircraftId: string): string | null {
    const holder = this.reservedEdges.get(edgeKey(a, b));
    return holder && holder !== aircraftId ? holder : null;
  }

  public isSegmentBlocked(a: string, b: string, aircraftId: string): boolean {
    return Boolean(this.getBlockingAircraftId(a, b, aircraftId));
  }
}
