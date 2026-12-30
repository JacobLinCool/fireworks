<script lang="ts">
  import { view } from '../lib/view.svelte';

  let { lifted }: { lifted: boolean } = $props();
  const R = 44;
  let x = $state(0);
  let y = $state(0);
  let base: DOMRect | null = null;

  function move(e: PointerEvent) {
    if (!base || !view.stage) return;
    let dx = e.clientX - base.left - base.width / 2;
    let dy = e.clientY - base.top - base.height / 2;
    const d = Math.hypot(dx, dy);
    if (d > R) {
      dx *= R / d;
      dy *= R / d;
    }
    x = dx;
    y = dy;
    Object.assign(view.stage.rig.stick, { x: dx / R, y: dy / R });
  }
  function down(e: PointerEvent) {
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    base = el.getBoundingClientRect();
    move(e);
  }
  function up() {
    base = null;
    x = y = 0;
    if (view.stage) Object.assign(view.stage.rig.stick, { x: 0, y: 0 });
  }
  $effect(() => up);
</script>

<!-- 觸控專用；鍵盤使用者以 WASD 飛行 -->
<div class={['stick', { lifted }]} aria-hidden="true" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
  <i style:translate="{x}px {y}px"></i>
</div>

<style>
  .stick {
    position: absolute;
    z-index: 3;
    left: 20px;
    bottom: 110px;
    display: none;
    place-items: center;
    width: 116px;
    height: 116px;
    border: 2px solid rgb(180 191 230 / 0.55);
    border-radius: 50%;
    background: rgb(16 26 66 / 0.4);
    touch-action: none;
  }
  .lifted {
    bottom: calc(54dvh + 14px);
  }
  i {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background: var(--text);
  }
  @media (pointer: coarse) {
    .stick {
      display: grid;
    }
  }
</style>
