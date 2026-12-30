/** Things that happen once: sounds, bubbles, steps. State lives in the stores, moments travel here. */
export class Bus<M> {
  private on_ = new Map<keyof M, Set<(p: any) => void>>();
  on<K extends keyof M>(k: K, f: (p: M[K]) => void): () => void { const s = this.on_.get(k) ?? new Set(); s.add(f); this.on_.set(k, s); return () => void s.delete(f); }
  emit<K extends keyof M>(k: K, p: M[K]) { for (const f of this.on_.get(k) ?? []) f(p); }
}
