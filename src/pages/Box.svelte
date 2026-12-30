<script lang="ts">
  import LogOut from '@lucide/svelte/icons/log-out';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Plus from '@lucide/svelte/icons/plus';
  import Share from '@lucide/svelte/icons/share-2';
  import Trash from '@lucide/svelte/icons/trash-2';
  import type { Firework } from '../../shared/api';
  import { cleanName, LIMITS } from '../../shared/recipe';
  import { game } from '../lib/game.svelte';
  import { share } from '../lib/share';
  import { toast } from '../lib/toast.svelte';
  import { PANEL, view } from '../lib/view.svelte';
  import Gate from '../ui/Gate.svelte';
  import Plate from '../ui/Plate.svelte';

  let selected = $state<string | null>(null);
  let confirming = $state(false);
  const me = $derived(game.me);
  const picked = $derived(selected ? game.find(selected) : undefined);
  const mine = $derived(!!selected && game.owns(selected));

  $effect(() => {
    const stage = view.stage;
    if (!stage) return;
    view.reset(PANEL);
    stage.rig.frame([0, 110, 0], 260, 0);
    stage.onTap = (x, z) => picked && fire(picked, x, z);
  });

  const fire = (f: Firework, x = (Math.random() - 0.5) * 60, z = 0) =>
    view.stage?.timeline.add({ t: view.stage.timeline.time, recipe: f.recipe, x, z });

  // 選取的同時直接放給你看
  function select(f: Firework) {
    selected = f.id;
    confirming = false;
    view.stage?.sound.unlock();
    fire(f);
  }

  async function discard() {
    if (!picked) return;
    if (!confirming) return void (confirming = true);
    const f = picked;
    selected = null;
    confirming = false;
    if (await game.discard(f)) toast(`「${f.name}」移除了`);
  }

  async function rename(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const name = cleanName(input.value);
    if (!name || name === me?.name) return void (input.value = me?.name ?? '');
    if (await game.rename(name)) toast('名字改好了');
  }
</script>

{#snippet tile(f: Firework)}
  <button class="tile" aria-pressed={selected === f.id} onclick={() => select(f)}><Plate recipe={f.recipe} /><span>{f.name}</span></button>
{/snippet}

{#if me}
  <section class="panel">
    <div class="scroll">
      <h1>煙火箱</h1>
      <div class="who">
        <label>
          <span class="soft">別人看到的名字</span>
          <input class="field" value={me.name} maxlength={LIMITS.nameLength} onchange={rename} onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        </label>
        <button class="btn quiet" onclick={() => game.signOut()}><LogOut size={16} />登出</button>
      </div>

      <h2>我做的 <small class="soft num">{me.fireworks.length}/{LIMITS.fireworks}</small></h2>
      <div class="grid">
        {#each me.fireworks as f (f.id)}{@render tile(f)}{/each}
        {#if me.fireworks.length < LIMITS.fireworks}
          <a class="tile new" href="/studio"><i><Plus size={22} /></i><span>做一顆</span></a>
        {/if}
      </div>

      <h2>收藏的 <small class="soft num">{me.claimed.length}/{LIMITS.claims}</small></h2>
      {#if me.claimed.length}
        <div class="grid">{#each me.claimed as f (f.id)}{@render tile(f)}{/each}</div>
      {:else}
        <p class="soft">朋友分享的煙火，領取之後會放在這裡，也能編進你的秀。</p>
      {/if}
    </div>
    {#if picked}
      <div class="foot">
        <div class="picked">
          <strong>{picked.name}</strong>
          {#if !mine}<a class="soft" href="/user/{picked.by.id}">{picked.by.name}</a>{/if}
        </div>
        {#if mine}<a class="btn icon" href="/studio/{picked.id}" aria-label="修改" title="修改"><Pencil size={18} /></a>{/if}
        <button class="btn icon" onclick={() => share(`/firework/${picked.id}`, picked.name)} aria-label="分享" title="分享"><Share size={18} /></button>
        <button class={['btn', confirming ? 'main' : 'icon']} onclick={discard} onblur={() => (confirming = false)} aria-label={mine ? '刪除' : '放棄收藏'} title={mine ? '刪除' : '放棄收藏'}>
          {#if confirming}確定移除{:else}<Trash size={18} />{/if}
        </button>
      </div>
    {/if}
  </section>
{:else}
  <Gate title="煙火箱" text="登入後，你做的煙火和朋友送的煙火都會收在這裡。" />
{/if}

<style>
  .who {
    display: flex;
    align-items: end;
    gap: 8px;
    margin: 14px 0 4px;
  }
  .who label {
    flex: 1;
    font-size: 0.88rem;
  }
  .who .field {
    margin-top: 4px;
  }
  h2 {
    margin: 26px 0 10px;
  }
  small {
    margin-left: 4px;
    font: 500 0.88rem system-ui;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 12px 9px;
  }
  .tile {
    display: grid;
    gap: 4px;
    min-width: 0;
    padding: 0;
    border: 0;
    border-radius: 7px;
    background: none;
    font-size: 0.8rem;
    text-align: center;
    text-decoration: none;
    content-visibility: auto;
    contain-intrinsic-size: 80px 104px;
    transition: scale 0.25s var(--ease);
  }
  .tile:active {
    scale: 0.93;
  }
  .tile span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tile[aria-pressed='true'] :global(svg) {
    box-shadow: 0 0 0 3px var(--gold);
  }
  .tile[aria-pressed='true'] {
    content-visibility: visible;
  }
  .new i {
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    border: 2px dashed var(--line);
    border-radius: 7px;
    color: var(--gold);
  }
  .new:hover i {
    background: var(--ink-2);
  }
  .foot {
    align-items: center;
  }
  .picked {
    flex: 1;
    display: grid;
    min-width: 0;
  }
  .picked > * {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .icon {
    width: 44px;
    padding: 0;
  }
</style>
