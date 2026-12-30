<script lang="ts">
  import { SALTS } from '../lib/presets';
  let { label, value = $bindable() }: { label: string; value: number } = $props();
  const css = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
  const current = $derived(SALTS.find((s) => s.hex === value)?.name ?? '自訂');
</script>

<fieldset>
  <legend>{label}<span>{current}</span></legend>
  <div>
    {#each SALTS as s (s.hex)}
      <button type="button" style:background={css(s.hex)} aria-label={s.name} title={s.name} aria-pressed={value === s.hex} onclick={() => (value = s.hex)}></button>
    {/each}
    <input type="color" aria-label="{label}自訂顏色" title="自訂顏色" bind:value={() => css(value), (v) => (value = parseInt(v.slice(1), 16))} />
  </div>
</fieldset>

<style>
  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
  }
  legend {
    display: flex;
    justify-content: space-between;
    width: 100%;
    margin-bottom: 7px;
    padding: 0;
    font-size: 0.9rem;
  }
  span {
    color: var(--gold);
  }
  div {
    display: grid;
    grid-template-columns: repeat(11, 1fr);
    gap: 5px;
  }
  button,
  input {
    width: 100%;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 5px;
    transition: scale 0.25s var(--ease);
  }
  button:hover {
    scale: 1.12;
  }
  button[aria-pressed='true'] {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
  input {
    background: conic-gradient(#f33, #fc3, #3f6, #3cf, #63f, #f3a, #f33);
    cursor: pointer;
  }
  input::-webkit-color-swatch-wrapper,
  input::-webkit-color-swatch {
    opacity: 0;
  }
  input::-moz-color-swatch {
    opacity: 0;
  }
</style>
