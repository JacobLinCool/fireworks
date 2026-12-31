<script lang="ts">
  import Share from '@lucide/svelte/icons/share-2';
  import type { Firework } from '../../shared/api';
  import { api, ApiError, explain } from '../lib/api';
  import { game } from '../lib/game.svelte';
  import { t } from '../lib/i18n.svelte';
  import { share } from '../lib/share';
  import { toast } from '../lib/toast.svelte';
  import { view } from '../lib/view.svelte';
  import type { Key } from '../locales';
  import Plate from '../ui/Plate.svelte';

  let { id }: { id: string } = $props();
  let remote = $state.raw<Firework | null>(null);
  let error = $state<Key | 'gone' | ''>('');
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
    if (f) document.title = `${f.name} · ${t('h.app')}`;
    return () => (document.title = t('h.app'));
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
      if (game.hasClaimed(id) || (await game.claim(f))) toast(t('fw.claimed', { name: f.name }));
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
        {t('fw.by')} <a href="/user/{f.by.id}">{f.by.name}</a>{#if f.claims}&ensp;·&ensp;{t('fw.claims', { n: f.claims })}{/if}
      </p>
    </div>
    <div class="actions">
      {#if mine}
        <a class="btn" href="/studio/{id}">{t('fw.edit')}</a>
      {:else if claimed}
        <a class="btn" href="/show">{t('fw.use')}</a>
      {:else}
        <button class="btn main" onclick={claim} disabled={claiming}>{t(claiming ? 'fw.claiming' : 'fw.claim')}</button>
      {/if}
      <button class={['btn', { main: mine }]} onclick={() => share(`/firework/${id}`, f.name)}><Share size={18} />{t('share')}</button>
    </div>
    <p class="tip soft">{t('fw.tip')}</p>
  </article>
{:else if error}
  <section class="panel lost">
    <div class="scroll">
      <h1>{t(error === 'gone' ? 'h.fwGone' : 'h.fwError')}</h1>
      <p class="soft">{t(error === 'gone' ? 'fw.gone' : error)}</p>
      {#if error !== 'gone'}<button class="btn" onclick={load}>{t('retry')}</button>{/if}
      <a class="btn main" href="/studio">{t('fw.makeOwn')}</a>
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
    flex-wrap: wrap;
    gap: 8px;
  }
  .actions > :first-child {
    flex: 1 0 auto;
  }
  .actions > :last-child {
    flex-grow: 0;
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
      anchor-name: --floor;
      bottom: max(14px, env(safe-area-inset-bottom));
    }
  }
</style>
