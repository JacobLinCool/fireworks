<script lang="ts">
  import Pause from '@lucide/svelte/icons/pause';
  import Play from '@lucide/svelte/icons/play';
  import Restart from '@lucide/svelte/icons/rotate-ccw';
  import Share from '@lucide/svelte/icons/share-2';
  import Gift from '@lucide/svelte/icons/gift';
  import { fly } from 'svelte/transition';
  import type { Firework, PublicUser } from '../../shared/api';
  import { api, ApiError, explain } from '../lib/api';
  import { game } from '../lib/game.svelte';
  import { compose, toLaunches } from '../lib/presets';
  import { share } from '../lib/share';
  import { toast } from '../lib/toast.svelte';
  import { view } from '../lib/view.svelte';
  import Plate from '../ui/Plate.svelte';

  let { id }: { id: string } = $props();
  let remote = $state.raw<PublicUser | null>(null);
  let error = $state('');
  let phase = $state<'ready' | 'playing' | 'ended'>('ready');
  let listing = $state(false);
  let idle = $state(false);

  // 看自己的秀時直接用本地最新資料，剛儲存的內容不必等快取更新
  const me = $derived(game.me?.id === id ? game.me : null);
  const user = $derived(me ? { ...me, fireworks: [...me.fireworks, ...me.claimed] } : remote);
  const saved = $derived(user?.show?.cues.length ? user.show : null);
  const title = $derived(saved?.title || (user ? `${user.name} 的煙火秀` : ''));

  const program = $derived.by(() => {
    if (!user) return null;
    const find = new Map(user.fireworks.map((f) => [f.id, f]));
    const list = saved ? saved.ids.map((i) => find.get(i)) : user.fireworks.filter((f) => f.by.id === id);
    const recipes = list.map((f) => f?.recipe);
    const cues = saved ? saved.cues : compose(recipes.filter((r) => !!r));
    return { list: list.filter((f): f is Firework => !!f), launches: toLaunches(cues, recipes) };
  });
  let length = $state(0);

  async function load() {
    error = '';
    if (me) return;
    try {
      remote = await api.user(id);
    } catch (e) {
      error = e instanceof ApiError && e.code === 'not_found' ? 'gone' : explain(e);
    }
  }
  $effect(() => void load());
  $effect(() => {
    if (title) document.title = `${title}｜放煙火`;
    return () => (document.title = '放煙火');
  });

  $effect(() => {
    const stage = view.stage;
    if (!stage || !program) return;
    view.reset();
    stage.timeline.playing = false;
    stage.timeline.set(program.launches);
    length = stage.timeline.length;
    stage.rig.frame([0, 78, 0], 390, 0.16);
    stage.timeline.onEnd = () => {
      phase = 'ended';
      stage.timeline.playing = false;
    };
    phase = 'ready';
  });

  function start() {
    const stage = view.stage;
    if (!stage) return;
    stage.sound.unlock();
    stage.timeline.seek(0);
    stage.timeline.playing = true;
    if (saved?.camera && phase === 'ready') stage.rig.restore(saved.camera);
    phase = 'playing';
  }
  function toggle() {
    if (view.stage) view.stage.timeline.playing = !view.stage.timeline.playing;
  }
  function seek(t: number) {
    if (!view.stage) return;
    view.stage.timeline.seek(t);
    if (phase === 'ended') {
      phase = 'playing';
      view.stage.timeline.playing = true;
    }
  }

  // 觀賞時手停下來，控制列就自動退場
  let timer = 0;
  function wake() {
    idle = false;
    clearTimeout(timer);
    timer = window.setTimeout(() => (idle = true), 3200);
  }

  async function claim(f: Firework) {
    if (!(await game.signIn())) return;
    if (game.owns(f.id) || game.hasClaimed(f.id)) return;
    if (await game.claim(f)) toast(`「${f.name}」收進煙火箱了`);
  }
  const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
</script>

<svelte:window onpointermove={wake} onpointerdown={wake} onkeydown={wake} />

{#if user && program}
  {#if !program.launches.length}
    <section class="center on-sky">
      <h1>湖面還很安靜</h1>
      <p>{user.name} 還沒準備好煙火。</p>
      <a class="btn main big" href="/studio">{me ? '做第一顆煙火' : '自己做一顆'}</a>
    </section>
  {:else if phase !== 'playing'}
    <section class="center on-sky" in:fly={{ y: 16, duration: 500 }}>
      <p class="title">{title}</p>
      <p>{user.name} 放的煙火，{program.launches.length} 發，{clock(length)}</p>
      <div class="go">
        <button class="btn main big" onclick={start} disabled={!view.stage}>
          {#if phase === 'ended'}<Restart size={20} />再看一次{:else}<Play size={20} />開始觀賞{/if}
        </button>
        {#if phase === 'ended'}<button class="btn big" onclick={() => (listing = true)}><Gift size={20} />領取這些煙火</button>{/if}
        {#if me}<a class="btn big" href="/show">編排</a>{/if}
        <button class="btn big" onclick={() => share(`/user/${id}`, title)}><Share size={20} />分享</button>
      </div>
    </section>
  {/if}

  {#if phase === 'playing'}
    <div class={['bar', { idle: idle && view.playing && !listing }]}>
      <button class="btn icon" onclick={toggle} aria-label={view.playing ? '暫停' : '播放'}>
        {#if view.playing}<Pause size={20} />{:else}<Play size={20} />{/if}
      </button>
      <span class="num">{clock(view.time)}</span>
      <input
        type="range" min="0" max={length} step="0.05" aria-label="播放進度"
        style:--fill="{(view.time / length) * 100}%"
        bind:value={() => Math.min(length, view.time), seek}
      />
      <span class="num soft">{clock(length)}</span>
      <button class="btn icon" onclick={() => (listing = !listing)} aria-expanded={listing} aria-label="這場秀的煙火" title="這場秀的煙火"><Gift size={20} /></button>
      <button class="btn icon" onclick={() => share(`/user/${id}`, title)} aria-label="分享" title="分享"><Share size={20} /></button>
    </div>
  {/if}

  {#if listing}
    <aside transition:fly={{ y: 24, duration: 280 }}>
      <header>
        <h2>這場秀的煙火</h2>
        <button class="btn quiet" onclick={() => (listing = false)}>關閉</button>
      </header>
      <ul>
        {#each program.list as f (f.id)}
          <li>
            <a class="art" href="/firework/{f.id}" aria-label={f.name}><Plate recipe={f.recipe} /></a>
            <div><strong>{f.name}</strong><span class="soft">{f.by.name}</span></div>
            {#if game.owns(f.id)}<span class="soft">你做的</span>
            {:else if game.hasClaimed(f.id)}<span class="soft">已收藏</span>
            {:else}<button class="btn" onclick={() => claim(f)}>領取</button>{/if}
          </li>
        {/each}
      </ul>
    </aside>
  {/if}
{:else if error}
  <section class="center on-sky">
    <h1>{error === 'gone' ? '找不到這場煙火秀' : '沒能載入煙火秀'}</h1>
    <p>{error === 'gone' ? '連結可能不完整，跟朋友再要一次看看。' : error}</p>
    {#if error === 'gone'}<a class="btn main big" href="/">回到湖邊</a>
    {:else}<button class="btn main big" onclick={load}>再試一次</button>{/if}
  </section>
{/if}

<style>
  .center {
    position: absolute;
    left: clamp(20px, 4vw, 64px);
    bottom: clamp(28px, 7vh, 72px);
    max-width: min(760px, calc(100vw - 40px));
    display: grid;
    gap: 12px;
    justify-items: start;
  }
  .title {
    font-size: clamp(2rem, 5.2vw, 4.2rem);
    font-weight: 900;
    line-height: 1.12;
    letter-spacing: -0.02em;
    overflow-wrap: anywhere;
    text-wrap: balance;
  }
  .center h1 {
    font-size: clamp(1.8rem, 4.4vw, 3.4rem);
  }
  .go {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 8px;
  }
  .bar {
    position: absolute;
    bottom: max(14px, env(safe-area-inset-bottom));
    left: 50%;
    display: flex;
    align-items: center;
    gap: 10px;
    width: min(720px, calc(100vw - 20px));
    padding: 8px;
    translate: -50% 0;
    border-radius: 12px;
    background: var(--ink);
    transition: opacity 0.5s, translate 0.5s var(--ease);
  }
  .bar.idle:not(:focus-within) {
    opacity: 0;
    translate: -50% 12px;
  }
  .bar input {
    flex: 1;
    min-width: 0;
    height: 44px;
    margin: 0;
    appearance: none;
    background: transparent;
    cursor: pointer;
  }
  .bar input::-webkit-slider-runnable-track {
    height: 5px;
    border-radius: 3px;
    background: linear-gradient(90deg, var(--gold) var(--fill), var(--ink-3) var(--fill));
  }
  .bar input::-moz-range-track {
    height: 5px;
    border-radius: 3px;
    background: linear-gradient(90deg, var(--gold) var(--fill), var(--ink-3) var(--fill));
  }
  .bar input::-webkit-slider-thumb {
    appearance: none;
    width: 16px;
    height: 16px;
    margin-top: -5.5px;
    border-radius: 50%;
    background: var(--text);
  }
  .icon {
    width: 44px;
    padding: 0;
    flex: none;
  }
  aside {
    position: absolute;
    z-index: 4;
    bottom: 84px;
    left: 50%;
    display: flex;
    flex-direction: column;
    width: min(420px, calc(100vw - 20px));
    max-height: min(460px, 60dvh);
    translate: -50% 0;
    border-radius: 12px;
    background: var(--ink);
    overflow: hidden;
  }
  aside header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 8px 8px 16px;
  }
  ul {
    margin: 0;
    padding: 0 16px 12px;
    list-style: none;
    overflow-y: auto;
  }
  li {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 7px 0;
  }
  li div {
    flex: 1;
    display: grid;
    min-width: 0;
  }
  li div > * {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .art {
    flex: 0 0 50px;
    border-radius: 6px;
  }
</style>
