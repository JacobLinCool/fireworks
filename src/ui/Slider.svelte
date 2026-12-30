<script lang="ts">
  let {
    label,
    value = $bindable(),
    range,
    unit = '',
    format,
  }: {
    label: string;
    value: number;
    range: readonly [number, number, number];
    unit?: string;
    format?: (v: number) => string;
  } = $props();
  const fill = $derived(((value - range[0]) / (range[1] - range[0])) * 100);
</script>

<label>
  <span>{label}</span>
  <span class="value num">{format ? format(value) : value + unit}</span>
  <input type="range" min={range[0]} max={range[1]} step={range[2]} bind:value style:--fill="{fill}%" />
</label>

<style>
  label {
    display: grid;
    grid-template-columns: 1fr auto;
    font-size: 0.9rem;
  }
  .value {
    color: var(--gold);
  }
  input {
    grid-column: 1 / -1;
    appearance: none;
    width: 100%;
    height: 30px;
    margin: 0;
    background: transparent;
    cursor: grab;
    touch-action: pan-y;
  }
  input:active {
    cursor: grabbing;
  }
  input::-webkit-slider-runnable-track {
    height: 5px;
    border-radius: 3px;
    background: linear-gradient(90deg, var(--gold) var(--fill), var(--ink-3) var(--fill));
  }
  input::-moz-range-track {
    height: 5px;
    border-radius: 3px;
    background: linear-gradient(90deg, var(--gold) var(--fill), var(--ink-3) var(--fill));
  }
  input::-webkit-slider-thumb {
    appearance: none;
    width: 20px;
    height: 20px;
    margin-top: -7.5px;
    border-radius: 50%;
    background: var(--text);
    transition: scale 0.2s var(--ease);
  }
  input::-moz-range-thumb {
    width: 20px;
    height: 20px;
    border: 0;
    border-radius: 50%;
    background: var(--text);
  }
  input:active::-webkit-slider-thumb {
    scale: 1.25;
  }
</style>
