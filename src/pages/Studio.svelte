<script lang="ts">
  import FileJson from '@lucide/svelte/icons/file-braces';
  import Dice from '@lucide/svelte/icons/dices';
  import Plus from '@lucide/svelte/icons/plus';
  import Trash from '@lucide/svelte/icons/trash-2';
  import { untrack } from 'svelte';
  import { cleanName, HEIGHT_RANGE, LIMITS, parseRecipe, RANGES, type Layer, type Recipe, type Shape } from '../../shared/recipe';
  import { duration, riseTime } from '../engine/timing';
  import { game } from '../lib/game.svelte';
  import { layer, PRESETS, randomRecipe } from '../lib/presets';
  import { router } from '../lib/router.svelte';
  import { toast } from '../lib/toast.svelte';
  import { PANEL, view } from '../lib/view.svelte';
  import DrawPad from '../ui/DrawPad.svelte';
  import Plate from '../ui/Plate.svelte';
  import RecipeFile from '../ui/RecipeFile.svelte';
  import Slider from '../ui/Slider.svelte';
  import Swatches from '../ui/Swatches.svelte';

  let { id }: { id?: string } = $props();
  const DRAFT = 'fireworks:draft';
  const SHAPE_NAMES: Record<Shape, string> = {
    sphere: '圓球', ring: '圓環', saturn: '土星', heart: '愛心', star: '星形', spiral: '漩渦', fountain: '噴泉', draw: '手繪',
  };
  const SMILE = [30, 36, 34, 32, 38, 36, 62, 36, 66, 32, 70, 36, 24, 58, 29, 67, 36, 74, 45, 78, 55, 78, 64, 74, 71, 67, 76, 58];

  function initial(): { name: string; recipe: Recipe } {
    const existing = id && game.me?.fireworks.find((f) => f.id === id);
    if (existing) return { name: existing.name, recipe: existing.recipe };
    if (!id) {
      try {
        const saved = JSON.parse(localStorage.getItem(DRAFT) ?? 'null') as { name: string; recipe: unknown } | null;
        const recipe = parseRecipe(saved?.recipe);
        if (saved && recipe) return { name: cleanName(saved.name), recipe };
      } catch {
        // 草稿壞掉就從預設配方開始
      }
    }
    return { name: '', recipe: PRESETS[0]!.recipe };
  }

  const first = untrack(initial);
  let name = $state(first.name);
  let recipe = $state<Recipe>(structuredClone(first.recipe));
  let active = $state(0);
  let saving = $state(false);
  let filing = $state(false);
  let loads = $state(0); // 換掉整份配方時，讓手繪板清掉舊筆跡
  let loaded = untrack(() => !id || !!game.me);

  const current = $derived(recipe.layers[active] ?? recipe.layers[0]!);
  const stars = $derived(recipe.layers.reduce((n, l) => n + l.count, 0));
  const tooMany = $derived(stars > LIMITS.stars);
  const missing = $derived(!!id && game.status !== 'loading' && !game.owns(id));
  const full = $derived(!id && (game.me?.fireworks.length ?? 0) >= LIMITS.fireworks);

  // 直接打開編輯網址時，等個人資料到了再填入
  $effect(() => {
    if (loaded || !game.me) return;
    loaded = true;
    const f = untrack(initial);
    name = f.name;
    recipe = structuredClone(f.recipe);
  });

  let playing: Recipe | null = null;
  function loop(r: Recipe) {
    view.stage!.timeline.loop = { from: riseTime(r) - 0.75, to: duration(r) + 0.1 };
  }

  $effect(() => {
    const stage = view.stage;
    if (!stage) return;
    return untrack(() => {
      view.reset(PANEL);
      const r = $state.snapshot(recipe) as Recipe;
      playing = r;
      stage.timeline.set([{ t: 0, recipe: r, x: 0, z: 0 }]);
      loop(r);
      stage.timeline.seek(riseTime(r) - 0.75);
      stage.rig.frame([0, r.height - 4, 0], 175, 0.06);
      return () => (playing = null);
    });
  });

  // 每次調整都在下一幀原地換掉配方，正在燃燒的煙火會立刻跟著變
  let queued = 0;
  $effect(() => {
    const next = $state.snapshot(recipe) as Recipe;
    const draft = { name, recipe: next };
    cancelAnimationFrame(queued);
    queued = requestAnimationFrame(() => {
      if (!id) localStorage.setItem(DRAFT, JSON.stringify(draft));
      if (!view.stage || !playing || playing === next) return;
      view.stage.timeline.swap(playing, next);
      view.stage.rig.focus.y = next.height - 4;
      playing = next;
      loop(next);
    });
  });

  function load(r: Recipe) {
    recipe = structuredClone(r);
    active = 0;
    loads++;
    view.stage?.timeline.seek(riseTime(r) - 0.75);
  }
  function setShape(shape: Shape) {
    current.shape = shape;
    if (shape === 'draw') current.points ??= [...SMILE];
  }
  function addLayer() {
    recipe.layers.push(layer({ count: Math.min(80, Math.max(8, LIMITS.stars - stars)), radius: 28, colors: [current.colors[1], current.colors[0]] }));
    active = recipe.layers.length - 1;
  }
  function removeLayer() {
    recipe.layers.splice(active, 1);
    active = Math.max(0, active - 1);
  }

  async function save() {
    const clean = cleanName(name);
    if (!clean) {
      toast('先幫煙火取個名字', true);
      document.getElementById('firework-name')?.focus();
      return;
    }
    saving = true;
    try {
      if (!(await game.signIn())) return;
      const data = $state.snapshot(recipe) as Recipe;
      if (id) {
        if (await game.update(id, clean, data)) {
          toast('已更新');
          router.go(`/firework/${id}`);
        }
        return;
      }
      const made = await game.create(clean, data);
      if (made) {
        localStorage.removeItem(DRAFT);
        toast(`「${made.name}」完成了`);
        router.go(`/firework/${made.id}`);
      }
    } finally {
      saving = false;
    }
  }

  const percent = (v: number) => `${Math.round(v * 100)}%`;
</script>

<section class="panel">
  {#if missing}
    <div class="scroll stack">
      <h1>這不是你的煙火</h1>
      <p class="soft">只有作者本人登入後才能修改。</p>
      <a class="btn main" href="/studio">做一顆新的</a>
    </div>
  {:else}
    <div class="scroll stack">
      <div class="name">
        <input id="firework-name" class="field" placeholder="幫煙火取個名字" aria-label="煙火名稱" maxlength={LIMITS.nameLength} bind:value={name} />
        <button class="btn" onclick={() => load(randomRecipe())} title="隨機調一顆"><Dice size={20} />隨機</button>
        <button class="btn file" onclick={() => (filing = !filing)} aria-expanded={filing} aria-label="匯入與匯出設定檔" title="匯入與匯出設定檔"><FileJson size={20} /></button>
      </div>
      {#if filing}
        <RecipeFile {name} {recipe} onload={(n, r) => { name = n; load(r); }} />
      {/if}

      {#if !id}
        <div class="presets" role="group" aria-label="從範本開始">
          {#each PRESETS as p (p.name)}
            <button onclick={() => load(p.recipe)}><Plate recipe={p.recipe} />{p.name}</button>
          {/each}
        </div>
      {/if}

      <div class="tabs" role="group" aria-label="花層">
        {#each recipe.layers as _, i}
          <button aria-pressed={i === active} onclick={() => (active = i)}>第 {i + 1} 層</button>
        {/each}
        {#if recipe.layers.length < LIMITS.layers}
          <button class="add" onclick={addLayer} disabled={stars > LIMITS.stars - 8} aria-label="加一層"><Plus size={18} /></button>
        {/if}
      </div>

      <div class="shapes" role="group" aria-label="形狀">
        {#each Object.entries(SHAPE_NAMES) as [shape, text] (shape)}
          <button aria-pressed={current.shape === shape} onclick={() => setShape(shape as Shape)}>
            <Plate bare recipe={{ v: 1, height: 100, tail: 0, layers: [layer({ shape: shape as Shape, count: 34, fall: 0, tilt: shape === 'ring' || shape === 'saturn' ? 18 : shape === 'spiral' ? 80 : 0, colors: [0xffc24a, 0xf4f1ea], points: SMILE }) satisfies Layer] }} />
            {text}
          </button>
        {/each}
      </div>
      {#if current.shape === 'draw' && current.points}
        {#key `${active}:${loads}`}<DrawPad bind:points={current.points} />{/key}
      {/if}

      <Swatches label="綻放時" bind:value={current.colors[0]} />
      <Swatches label="消散時" bind:value={current.colors[1]} />

      <div class="sliders">
        <Slider label="星數" range={RANGES.count} bind:value={current.count} />
        <Slider label="花徑" range={RANGES.radius} unit=" m" bind:value={current.radius} />
        <Slider label="燃燒" range={RANGES.life} unit=" 秒" bind:value={current.life} />
        <Slider label="垂落" range={RANGES.fall} format={percent} bind:value={current.fall} />
        <Slider label="拖尾" range={RANGES.trail} unit=" 秒" bind:value={current.trail} />
        <Slider label="星的大小" range={RANGES.size} unit="×" bind:value={current.size} />
        <Slider label="金粉" range={RANGES.glitter} format={percent} bind:value={current.glitter} />
        <Slider label="閃爍" range={RANGES.strobe} format={percent} bind:value={current.strobe} />
        <Slider label="延遲" range={RANGES.delay} unit=" 秒" bind:value={current.delay} />
        <Slider label="傾斜" range={RANGES.tilt} unit="°" bind:value={current.tilt} />
      </div>
      <div class="row">
        <label class="check"><input type="checkbox" bind:checked={current.split} />燒到一半再裂開一次</label>
        {#if recipe.layers.length > 1}
          <button class="btn quiet" onclick={removeLayer}><Trash size={16} />移除這層</button>
        {/if}
      </div>

      <h2>升空</h2>
      <Slider label="開花高度" range={HEIGHT_RANGE} unit=" m" bind:value={recipe.height} />
      <Swatches label="尾焰" bind:value={recipe.tail} />
    </div>
    <div class="foot">
      {#if full}
        <p class="soft">十顆煙火都滿了。先到<a href="/box">煙火箱</a>清出一格。</p>
      {:else if tooMany}
        <p class="soft">星數合計 {stars}，上限是 {LIMITS.stars}。</p>
      {:else}
        <button class="btn main" onclick={save} disabled={saving}>{saving ? '儲存中' : id ? '儲存修改' : '完成這顆煙火'}</button>
      {/if}
    </div>
  {/if}
</section>

<style>
  .stack {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .name,
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .file {
    flex: none;
    width: 44px;
    padding: 0;
  }
  .file[aria-expanded='true'] {
    background: var(--gold);
    color: var(--ink);
  }
  .foot .btn {
    flex: 1;
  }
  .presets {
    display: flex;
    flex: none;
    gap: 8px;
    margin: 0 -18px;
    padding: 2px 18px 6px;
    overflow-x: auto;
    scroll-snap-type: x proximity;
  }
  .presets button {
    flex: 0 0 72px;
    display: grid;
    gap: 4px;
    padding: 0;
    border: 0;
    border-radius: 7px;
    background: none;
    font-size: 0.8rem;
    scroll-snap-align: center;
    transition: scale 0.25s var(--ease);
  }
  .presets button:active {
    scale: 0.94;
  }
  .tabs {
    display: flex;
    gap: 4px;
    margin-bottom: -6px;
  }
  .tabs button {
    flex: 1;
    min-height: 40px;
    border: 0;
    border-radius: 7px;
    background: var(--ink-2);
    color: var(--soft);
    font-weight: 600;
  }
  .tabs .add {
    flex: 0 0 44px;
    display: grid;
    place-items: center;
  }
  .tabs button:hover {
    color: var(--text);
  }
  .tabs [aria-pressed='true'] {
    background: var(--ink-3);
    color: var(--text);
  }
  .shapes {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 5px;
  }
  .shapes button {
    padding: 4px 4px 6px;
    border: 0;
    border-radius: 8px;
    background: var(--ink-2);
    font-size: 0.82rem;
    transition: background 0.15s;
  }
  .shapes button :global(svg) {
    width: 62%;
    margin: 0 auto;
  }
  .shapes button:hover {
    background: var(--ink-3);
  }
  .shapes [aria-pressed='true'] {
    background: var(--ink-3);
    box-shadow: inset 0 0 0 2px var(--gold);
  }
  .sliders {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px 18px;
  }
  .check {
    display: flex;
    align-items: center;
    gap: 9px;
    min-height: 44px;
    cursor: pointer;
  }
  .check input {
    width: 20px;
    height: 20px;
    margin: 0;
  }
</style>
