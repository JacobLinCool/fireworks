<script lang="ts">
  import type { Recipe } from '../../shared/recipe';
  import { plate } from '../lib/plate';

  let { recipe, bare = false }: { recipe: Recipe; bare?: boolean } = $props();
  const p = $derived(plate(recipe));
</script>

<svg viewBox="0 0 100 100" aria-hidden="true" style:background={bare ? 'none' : p.ground}>
  {#each p.marks as m}
    <path d={m.d} stroke={m.color} stroke-width={m.width} />
  {/each}
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    aspect-ratio: 1;
    border-radius: inherit;
  }
  path {
    fill: none;
    stroke-linecap: round;
    transform-origin: 50px 50px;
    transition: scale 0.6s var(--ease);
  }
  :global(:is(button, a):hover) > svg path {
    scale: 1.1;
  }
</style>
