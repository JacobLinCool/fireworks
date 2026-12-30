<script lang="ts">
  import Share from '@lucide/svelte/icons/share-2';
  import type { Firework } from '../../shared/api';
  import { api, ApiError, explain } from '../lib/api';
  import { game } from '../lib/game.svelte';
  import { share } from '../lib/share';
  import { toast } from '../lib/toast.svelte';
  import { view } from '../lib/view.svelte';
  import Plate from '../ui/Plate.svelte';

  let { id }: { id: string } = $props();
  let remote = $state.raw<Firework | null>(null);
  let error = $state('');
  let claiming = $state(false);

  const f = $derived(game.find(id) ?? remote);
  const mine = $derived(game.owns(id));
  const claimed = $derived(game.hasClaimed(id));

  // 自己的或收藏過的煙火已經在本地，不需要發請求
  async function load() {
    error = '';
    if (game.find(id)) return;
    try {
      remote = await api.firework(id);
    } catch (e) {
      error = e instanceof ApiError && e.code === 'not_found' ? 'gone' : explain(e);
    }
  }
  $effect(() => void load());
  $effect(() => {
    if (f) document.title = `${f.name}｜放煙火`;
    return () => (document.title = '放煙火');
  });

  const recipe = $derived(f?.recipe);
  $effect(() => {
    const stage = view.stage;
    if (!stage || !recipe) return;
    view.reset({ y: 0.3 });
    const t = stage.timeline;
    const fire = (x = 0, z = 0) => t.add({ t: t.time, recipe, x, z });
    fire();
    t.onEnd = () => fire();
    stage.rig.frame([0, recipe.height * 0.6, 0], 265, 0.2);
    stage.onTap = fire;
  });

  async function claim() {
    if (!f) return;
    claiming = true;
    try {
      if (!(await game.signIn())) return;
      if (game.owns(id)) return;
      if (game.hasClaimed(id) || (await game.claim(f))) toast(`「${f.name}」收進煙火箱了`);
    } finally {
      claiming = false;
    }
  }
</script>

{#if f}
  <article>
    <div class="art"><Plate recipe={f.recipe} /></div>
    <div class="info">
      <h1>{f.name}</h1>
      <p class="soft">
        <a href="/user/{f.by.id}">{f.by.name}</a> 製作{#if f.claims}，{f.claims} 人收藏{/if}
      </p>
    </div>
    <div class="actions">
      {#if mine}
        <a class="btn" href="/studio/{id}">修改</a>
      {:else if claimed}
        <a class="btn" href="/show">已收藏，拿去編秀</a>
      {:else}
        <button class="btn main" onclick={claim} disabled={claiming}>{claiming ? '領取中' : '領取這顆煙火'}</button>
      {/if}
      <button class={['btn', { main: mine }]} onclick={() => share(`/firework/${id}`, f.name)}><Share size={18} />分享</button>
    </div>
    <p class="tip soft">點一下夜空，在那裡再放一發。</p>
  </article>
{:else if error}
  <section class="panel lost">
    <div class="scroll">
      <h1>{error === 'gone' ? '這顆煙火已經熄滅' : '沒能載入煙火'}</h1>
      <p class="soft">{error === 'gone' ? '作者可能已經把它刪除，或是連結不完整。' : error}</p>
      {#if error !== 'gone'}<button class="btn" onclick={load}>再試一次</button>{/if}
      <a class="btn main" href="/studio">自己做一顆</a>
    </div>
  </section>
{/if}

<style>
  article {
    position: absolute;
    left: 14px;
    bottom: 14px;
    display: grid;
    grid-template-columns: 84px 1fr;
    align-items: center;
    gap: 12px 16px;
    width: min(420px, calc(100vw - 28px));
    padding: 16px;
    border-radius: 12px;
    background: var(--ink);
  }
  .art {
    border-radius: 7px;
  }
  h1 {
    font-family: inherit;
    font-weight: 800;
    font-size: 1.45rem;
    overflow-wrap: anywhere;
  }
  .actions {
    grid-column: 1 / -1;
    display: flex;
    gap: 8px;
  }
  .actions > :first-child {
    flex: 1;
  }
  .tip {
    grid-column: 1 / -1;
    font-size: 0.88rem;
  }
  .lost {
    bottom: auto;
    height: auto;
  }
  .lost .scroll {
    display: grid;
    gap: 14px;
  }
  @media (max-width: 760px) {
    article {
      bottom: max(14px, env(safe-area-inset-bottom));
    }
  }
</style>
