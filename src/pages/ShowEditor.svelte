<script lang="ts">
  import Camera from '@lucide/svelte/icons/camera';
  import Pause from '@lucide/svelte/icons/pause';
  import Play from '@lucide/svelte/icons/play';
  import Restart from '@lucide/svelte/icons/skip-back';
  import Trash from '@lucide/svelte/icons/trash-2';
  import Undo from '@lucide/svelte/icons/undo-2';
  import Wand from '@lucide/svelte/icons/wand-sparkles';
  import { untrack } from 'svelte';
  import { LIMITS, type Recipe } from '../../shared/recipe';
  import type { PlaceId } from '../../shared/places';
  import type { Camera as SavedCamera, Show } from '../../shared/show';
  import type { Launch } from '../engine/timeline';
  import { game } from '../lib/game.svelte';
  import { t } from '../lib/i18n.svelte';
  import { compose } from '../lib/presets';
  import { scene } from '../lib/scene.svelte';
  import { share } from '../lib/share';
  import { toast } from '../lib/toast.svelte';
  import { view } from '../lib/view.svelte';
  import Gate from '../ui/Gate.svelte';
  import Plate from '../ui/Plate.svelte';

  /** 編輯時每一發都是不可變物件，復原只要換回舊陣列 */
  interface Shot { t: number; id: string; x: number; z: number }
  const PX = 36; // 每秒寬度
  const MARK = 26;
  const LANES = 4;

  let title = $state('');
  let shots = $state.raw<Shot[]>([]);
  let camera = $state.raw<SavedCamera | undefined>();
  let city = $state<PlaceId | undefined>();
  /** 跟著當地天氣，或固定成晴朗的夜晚 */
  let live = $state(true);
  let history = $state.raw<Shot[][]>([]);
  let hand = $state<string | null>(null);
  let selected = $state.raw<Shot | null>(null);
  let dirty = $state(false);
  let saving = $state(false);
  let track = $state<HTMLElement>();
  let opened = false;

  const all = $derived(game.me ? [...game.me.fireworks, ...game.me.claimed] : []);
  const lookup = $derived(new Map(all.map((f) => [f.id, f])));
  const holding = $derived(hand && lookup.has(hand) ? hand : (all[0]?.id ?? null));
  const seconds = $derived(Math.max(30, Math.ceil((shots.at(-1)?.t ?? 0) / 1000) + 12));

  $effect(() => {
    const show = game.me?.show;
    if (opened || !game.me) return;
    opened = true;
    // 新的秀先用作者自己的場景；以前存的秀沒有場景，觀眾看到的是湖邊
    city = show ? (show.place ?? 'lake') : scene.current;
    live = show ? show.weather !== 'clear' : scene.live;
    if (!show) return;
    title = show.title;
    camera = show.camera;
    shots = show.cues.flatMap(([t, i, x, z]) => (lookup.has(show.ids[i]!) ? [{ t, id: show.ids[i]!, x, z }] : []));
  });

  // 同一發對應同一個 Launch，編輯時沒動到的煙火不會閃一下
  const launches = new WeakMap<Shot, Launch>();
  const toLaunch = (s: Shot, recipe: Recipe): Launch => {
    let l = launches.get(s);
    if (!l || l.recipe !== recipe) launches.set(s, (l = { t: s.t / 1000, recipe, x: s.x, z: s.z }));
    return l;
  };

  $effect(() => {
    const stage = view.stage;
    if (!stage || !game.me) return;
    untrack(() => {
      view.reset();
      stage.rig.inset.y = 200 / innerHeight;
      stage.timeline.playing = false;
      stage.rig.frame([0, 78, 0], 390, 0.16);
      stage.timeline.onEnd = () => (stage.timeline.playing = false);
      stage.onTap = place;
    });
  });
  $effect(() => {
    view.stage?.timeline.set(shots.flatMap((s) => (lookup.has(s.id) ? [toLaunch(s, lookup.get(s.id)!.recipe)] : [])));
  });

  // 編排時，右側的「場景」用來設定這場秀的城市
  $effect(() => {
    scene.fixed = city;
    scene.fixedLive = live;
  });
  const editing = $derived(!!game.me);
  $effect(() => {
    // 只看有沒有登入：儲存時 game.me 會更新，不能因此把場景清掉
    if (!editing) return;
    scene.edit = (p) => {
      city = p;
      dirty = true;
    };
    scene.editLive = (v) => {
      live = v;
      dirty = true;
    };
    return () => {
      scene.edit = null;
      scene.editLive = null;
      scene.fixed = undefined;
    };
  });

  function commit(next: Shot[]) {
    history = [...history.slice(-49), shots];
    shots = next.toSorted((a, b) => a.t - b.t);
    dirty = true;
  }
  function undo() {
    const last = history.at(-1);
    if (!last) return;
    history = history.slice(0, -1);
    shots = last;
    selected = null;
    dirty = true;
  }

  /** 點夜空：在目前時間放一發。暫停中就順便開始播放，馬上看得到結果 */
  function place(x: number, z: number) {
    const stage = view.stage;
    if (!stage || !holding) return;
    if (shots.length >= LIMITS.cues) return toast(t('show.maxShots', { max: LIMITS.cues }), true);
    const now = Math.round(stage.timeline.time * 1000);
    if (now > LIMITS.showMs) return toast(t('show.maxTime'), true);
    const shot = { t: now, id: holding, x, z };
    commit([...shots, shot]);
    selected = shot;
    stage.timeline.playing = true;
  }

  function auto() {
    const ids = all.map((f) => f.id);
    commit(compose(all.map((f) => f.recipe), Date.now()).map(([t, i, x, z]) => ({ t, id: ids[i]!, x, z })));
    selected = null;
    view.stage?.timeline.seek(0);
    if (view.stage) view.stage.timeline.playing = true;
  }
  function remove() {
    if (!selected) return;
    const gone = selected;
    commit(shots.filter((s) => s !== gone));
    selected = null;
  }
  function toggle() {
    const t = view.stage?.timeline;
    if (!t) return;
    if (!t.playing && t.time >= t.length) t.seek(0);
    t.playing = !t.playing;
  }

  // ── 時間軸 ──
  const placed = $derived.by(() => {
    const ends = Array(LANES).fill(-1e9) as number[];
    return shots.flatMap((shot) => {
      const f = lookup.get(shot.id);
      if (!f) return [];
      const x = (shot.t / 1000) * PX;
      let lane = ends.findIndex((e) => e <= x);
      if (lane < 0) lane = ends.indexOf(Math.min(...ends));
      ends[lane] = x + MARK - 4;
      return [{ shot, f, x, lane }];
    });
  });
  const timeAt = (e: PointerEvent) => {
    const r = track!.getBoundingClientRect();
    return Math.max(0, (e.clientX - r.left + track!.scrollLeft) / PX);
  };
  let drag: { shot: Shot; from: Shot[]; offset: number } | null = null;
  let scrubbing = false;

  function grab(e: PointerEvent, shot: Shot) {
    e.stopPropagation();
    (e.currentTarget as Element).closest('.track')!.setPointerCapture(e.pointerId);
    selected = shot;
    hand = shot.id;
    drag = { shot, from: shots, offset: timeAt(e) - shot.t / 1000 };
  }
  function scrub(e: PointerEvent) {
    if (e.pointerType === 'touch' && !(e.target as Element).closest('.ruler')) return;
    track!.setPointerCapture(e.pointerId);
    scrubbing = true;
    selected = null;
    view.stage?.timeline.seek(timeAt(e));
  }
  function move(e: PointerEvent) {
    if (scrubbing) return view.stage?.timeline.seek(timeAt(e));
    if (!drag) return;
    const t = Math.round(Math.min(LIMITS.showMs, Math.max(0, (timeAt(e) - drag.offset) * 1000)));
    if (Math.abs(t - drag.shot.t) < 40) return;
    const next = { ...drag.shot, t };
    shots = shots.map((s) => (s === drag!.shot ? next : s)).toSorted((a, b) => a.t - b.t);
    drag.shot = selected = next;
  }
  function drop() {
    scrubbing = false;
    if (drag && drag.from !== shots) {
      history = [...history.slice(-49), drag.from];
      dirty = true;
    }
    drag = null;
  }
  // 播放頭快離開畫面時把時間軸往前捲
  $effect(() => {
    const x = view.time * PX;
    if (!track || !view.playing || drag || scrubbing) return;
    if (x > track.scrollLeft + track.clientWidth * 0.85 || x < track.scrollLeft) track.scrollLeft = x - track.clientWidth * 0.2;
  });

  // ── 湖面位置圖 ──
  let mapDrag: Shot[] | null = null;
  function moveOnMap(e: PointerEvent) {
    if (!mapDrag || !selected) return;
    const r = (e.currentTarget as Element).getBoundingClientRect();
    let x = ((e.clientX - r.left) / r.width - 0.5) * 2 * LIMITS.field;
    let z = ((e.clientY - r.top) / r.height - 0.5) * 2 * LIMITS.field;
    const d = Math.hypot(x, z);
    if (d > LIMITS.field) {
      x *= LIMITS.field / d;
      z *= LIMITS.field / d;
    }
    const next = { ...selected, x: Math.round(x), z: Math.round(z) };
    shots = shots.map((s) => (s === selected ? next : s));
    selected = next;
  }
  function endMap() {
    if (mapDrag && mapDrag !== shots) {
      history = [...history.slice(-49), mapDrag];
      dirty = true;
    }
    mapDrag = null;
  }

  function onkeydown(e: KeyboardEvent) {
    const el = e.target as HTMLElement;
    if (el.closest('input')) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      undo();
    } else if (e.metaKey || e.ctrlKey) return;
    else if (e.key === 'Delete' || e.key === 'Backspace') remove();
    else if (/^[1-9]$/.test(e.key)) hand = all[+e.key - 1]?.id ?? hand;
    else if (e.key === 'Enter' && !el.closest('button, a')) toggle();
  }

  async function save(): Promise<boolean> {
    const ids = [...new Set(shots.map((s) => s.id))];
    const show: Show = {
      v: 1,
      title: title.trim(),
      ids,
      cues: shots.map((s) => [s.t, ids.indexOf(s.id), s.x, s.z]),
      ...(camera ? { camera } : {}),
      ...(city ? { place: city } : {}),
      ...(live ? {} : { weather: 'clear' }),
    };
    saving = true;
    const ok = await game.saveShow(show);
    saving = false;
    if (ok) dirty = false;
    return ok;
  }
  async function publish() {
    if (dirty && !(await save())) return;
    await share(`/user/${game.me!.id}`, title || t('show.mine'));
  }
  function useView() {
    camera = view.stage?.rig.save();
    dirty = true;
    toast(t('show.viewSet'));
  }
</script>

<svelte:window {onkeydown} onbeforeunload={(e) => dirty && e.preventDefault()} />

{#if !game.me}
  <Gate title={t('h.show')} text={t('show.gate')} />
{:else if !all.length}
  <section class="panel none">
    <div class="scroll">
      <h1>{t('h.needFireworks')}</h1>
      <p class="soft">{t('show.need')}</p>
      <a class="btn main" href="/studio">{t('user.first')}</a>
    </div>
  </section>
{:else}
  {#if selected}
    <div class="map">
      <svg
        viewBox="-270 -270 540 540" role="img" aria-label={t('show.map')}
        onpointerdown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); mapDrag = shots; moveOnMap(e); }}
        onpointermove={moveOnMap} onpointerup={endMap} onpointercancel={endMap}
      >
        <circle r="262" class="lake" />
        <path d="M0 -262V262M-262 0H262" class="cross" />
        <text y="250" text-anchor="middle">{t('show.shore')}</text>
        {#each shots as s}{#if s !== selected && Math.abs(s.t - selected.t) < 1500}<circle cx={s.x} cy={s.z} r="10" class="near" />{/if}{/each}
        <circle cx={selected.x} cy={selected.z} r="20" class="now" />
      </svg>
      <button class="btn quiet" onclick={remove}><Trash size={16} />{t('show.deleteShot')}</button>
    </div>
  {:else if !shots.length}
    <p class="empty on-sky">{t('show.empty')}</p>
  {/if}

  <section class="dock" aria-label={t('show.timeline')}>
    <div class="top">
      <button class="btn icon" onclick={() => view.stage?.timeline.seek(0)} aria-label={t('show.toStart')} title={t('show.toStart')}><Restart size={18} /></button>
      <button class="btn icon" onclick={toggle} aria-label={t(view.playing ? 'pause' : 'play')}>
        {#if view.playing}<Pause size={18} />{:else}<Play size={18} />{/if}
      </button>
      <input class="field" placeholder={t('show.name')} aria-label={t('show.name.label')} maxlength={LIMITS.nameLength} bind:value={title} oninput={() => (dirty = true)} />
      <button class="btn icon" onclick={undo} disabled={!history.length} aria-label={t('show.undo')} title={t('show.undo')}><Undo size={18} /></button>
      <button class="btn tool" onclick={auto} title={t('show.auto')}><Wand size={18} /><span>{t('show.auto')}</span></button>
      <button class="btn tool" onclick={useView} title={t('show.view')}><Camera size={18} /><span>{t('show.view')}</span></button>
      <button class="btn tool save" onclick={save} disabled={!dirty || saving}>{t(saving ? 'studio.saving' : dirty ? 'show.save' : 'show.saved')}</button>
      <button class="btn main" onclick={publish} disabled={!shots.length || saving}>{t('share')}</button>
    </div>
    <div class="hand" role="group" aria-label={t('show.pick')}>
      {#each all as f, i (f.id)}
        <button aria-pressed={holding === f.id} onclick={() => (hand = f.id)} title={f.name} aria-label={f.name}>
          <Plate recipe={f.recipe} />{#if i < 9}<kbd>{i + 1}</kbd>{/if}
        </button>
      {/each}
    </div>
    <!-- 時間軸的鍵盤操作由上方按鈕與快捷鍵提供 -->
    <div class="track" role="presentation" bind:this={track} onpointerdown={scrub} onpointermove={move} onpointerup={drop} onpointercancel={drop}>
      <div class="inner" style:width="{seconds * PX}px">
        <div class="ruler num">
          {#each { length: Math.ceil(seconds / 5) } as _, i}<span style:left="{i * 5 * PX}px">{i * 5}</span>{/each}
        </div>
        {#each placed as { shot, f, x, lane } (shot)}
          <button class="mark" aria-pressed={shot === selected} aria-label={t('show.mark', { name: f.name, t: (shot.t / 1000).toFixed(1) })} style:translate="{x}px {22 + lane * (MARK + 2)}px" onpointerdown={(e) => grab(e, shot)} onfocus={() => (selected = shot)}>
            <Plate recipe={f.recipe} />
          </button>
        {/each}
        <i class="head" style:translate="{view.time * PX}px 0"></i>
      </div>
    </div>
  </section>
{/if}

<style>
  .none {
    bottom: auto;
    height: auto;
  }
  .none .scroll {
    display: grid;
    gap: 14px;
  }
  .empty {
    position: absolute;
    bottom: 292px;
    left: 24px;
    max-width: 26em;
    font-size: 1.1rem;
    font-weight: 600;
    pointer-events: none !important;
  }
  .dock {
    anchor-name: --floor;
    position: absolute;
    right: 14px;
    bottom: 14px;
    left: 14px;
    display: grid;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 12px;
    background: var(--ink);
  }
  .top {
    display: flex;
    gap: 6px;
  }
  .top .field {
    flex: 1;
    min-width: 80px;
  }
  .icon {
    flex: none;
    width: 44px;
    padding: 0;
  }
  .save {
    min-width: 84px;
  }
  .hand {
    display: flex;
    gap: 7px;
    margin: -3px -3px;
    padding: 3px;
    overflow-x: auto;
  }
  .hand button {
    position: relative;
    flex: 0 0 52px;
    padding: 0;
    border: 0;
    border-radius: 7px;
    background: none;
    touch-action: pan-x;
    transition: scale 0.25s var(--ease);
  }
  .hand button:active {
    scale: 0.92;
  }
  .hand [aria-pressed='true'] {
    outline: 3px solid var(--gold);
    outline-offset: -1px;
  }
  kbd {
    position: absolute;
    right: 3px;
    bottom: 2px;
    font: 700 0.72rem/1 system-ui;
    text-shadow: 0 0 3px #000;
  }
  @media (pointer: coarse) {
    kbd {
      display: none;
    }
  }
  .track {
    position: relative;
    height: 142px;
    overflow-x: auto;
    overflow-y: hidden;
    border-radius: 8px;
    background: var(--night);
    cursor: text;
    touch-action: pan-x;
  }
  .inner {
    position: relative;
    min-width: 100%;
    height: 100%;
    background: repeating-linear-gradient(90deg, var(--ink-2) 0 1px, transparent 1px 180px);
  }
  .ruler {
    position: absolute;
    inset: 0 0 auto;
    height: 20px;
    background: var(--ink-2);
    touch-action: none;
  }
  .ruler span {
    position: absolute;
    padding-left: 5px;
    color: var(--soft);
    font-size: 0.75rem;
    line-height: 20px;
    pointer-events: none;
    user-select: none;
  }
  .mark {
    position: absolute;
    top: 0;
    left: 0;
    width: 26px;
    padding: 0;
    border: 0;
    border-radius: 5px;
    background: none;
    cursor: ew-resize;
    touch-action: none;
  }
  .mark[aria-pressed='true'] {
    z-index: 1;
    outline: 2px solid var(--gold);
  }
  .head {
    position: absolute;
    z-index: 2;
    top: 0;
    bottom: 0;
    left: -1px;
    width: 2px;
    background: var(--red-hot);
    pointer-events: none;
  }
  .map {
    position: absolute;
    top: calc(var(--head) + 4px);
    left: 14px;
    display: grid;
    width: 190px;
    padding: 12px 12px 4px;
    border-radius: 12px;
    background: var(--ink);
  }
  .map svg {
    cursor: crosshair;
    touch-action: none;
  }
  .lake {
    fill: var(--night);
    stroke: var(--line);
    stroke-width: 4;
  }
  .cross {
    stroke: var(--ink-3);
    stroke-width: 2;
  }
  .map text {
    fill: var(--soft);
    font-size: 34px;
  }
  .near {
    fill: var(--soft);
    opacity: 0.6;
  }
  .now {
    fill: var(--gold);
  }
  @media (max-width: 1080px) {
    .tool:not(.save) {
      width: 44px;
      padding: 0;
    }
    .tool span {
      display: none;
    }
  }
  @media (max-width: 760px) {
    .dock {
      right: 0;
      bottom: 0;
      left: 0;
      padding: 10px 10px max(10px, env(safe-area-inset-bottom));
      border-radius: 16px 16px 0 0;
    }
    .top {
      flex-wrap: wrap;
    }
    .top .field {
      flex: 1 0 calc(100% - 100px);
    }
    .top .main,
    .save {
      flex: 1;
    }
    .map {
      width: 150px;
    }
    .empty {
      right: 80px;
      bottom: 350px;
    }
  }
</style>
