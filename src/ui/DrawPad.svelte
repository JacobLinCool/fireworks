<script lang="ts">
  import { LIMITS } from '../../shared/recipe';
  import { t } from '../lib/i18n.svelte';

  let { points = $bindable() }: { points: number[] } = $props();
  let strokes = $state.raw<[number, number][][]>([]);
  let drawing = false;

  const at = (e: PointerEvent): [number, number] => {
    const r = (e.currentTarget as Element).getBoundingClientRect();
    const c = (v: number) => Math.round(Math.min(100, Math.max(0, v * 100)));
    return [c((e.clientX - r.left) / r.width), c((e.clientY - r.top) / r.height)];
  };

  /** 依筆畫長度分配點數，讓整個圖案的星距一致 */
  function resample() {
    const lengths = strokes.map((s) => s.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - s[i]![0], p[1] - s[i]![1]), 0));
    const total = lengths.reduce((a, b) => a + b, 0);
    const budget = LIMITS.drawPoints - strokes.length;
    if (budget < 1) return;
    const step = Math.max(2.5, total / budget);
    const out: number[] = [];
    for (const s of strokes) {
      out.push(...s[0]!);
      let left = step;
      for (let i = 1; i < s.length; i++) {
        let [ax, ay] = s[i - 1]!;
        const [bx, by] = s[i]!;
        let d = Math.hypot(bx - ax, by - ay);
        while (d >= left) {
          ax += ((bx - ax) * left) / d;
          ay += ((by - ay) * left) / d;
          out.push(Math.round(ax), Math.round(ay));
          d -= left;
          left = step;
        }
        left -= d;
      }
    }
    if (out.length >= 4) points = out.slice(0, LIMITS.drawPoints * 2);
  }

  function down(e: PointerEvent) {
    if (strokes.length >= 12) return;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drawing = true;
    strokes = [...strokes, [at(e)]];
  }
  function move(e: PointerEvent) {
    if (!drawing) return;
    const last = strokes.at(-1)!;
    const p = at(e);
    const q = last.at(-1)!;
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.5) return;
    strokes = [...strokes.slice(0, -1), [...last, p]];
    resample();
  }
  function up() {
    if (!drawing) return;
    drawing = false;
    resample();
  }
  const dots = $derived(Array.from({ length: points.length / 2 }, (_, i) => [points[i * 2]!, points[i * 2 + 1]!] as const));
</script>

<div>
  <svg viewBox="0 0 100 100" role="img" aria-label={t('draw.label')} onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
    {#each strokes as s}<polyline points={s.map((p) => p.join()).join(' ')} />{/each}
    {#each dots as [x, y]}<circle cx={x} cy={y} r="1.5" />{/each}
  </svg>
  <p class="soft">{t('draw.text')}</p>
  <button class="btn quiet" type="button" onclick={() => (strokes = [])} disabled={!strokes.length}>{t('draw.clear')}</button>
</div>

<style>
  div {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: 6px 10px;
    font-size: 0.88rem;
  }
  svg {
    grid-column: 1 / -1;
    width: 100%;
    max-height: 300px;
    border-radius: 8px;
    background: var(--night);
    cursor: crosshair;
    touch-action: none;
  }
  polyline {
    fill: none;
    stroke: var(--ink-3);
    stroke-width: 2.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  circle {
    fill: var(--gold);
    pointer-events: none;
  }
</style>
