<script lang="ts">
  import Shrink from '@lucide/svelte/icons/minimize';
  import { untrack } from 'svelte';
  import { fly } from 'svelte/transition';
  import { t } from './lib/i18n.svelte';
  import { router } from './lib/router.svelte';
  import { scene } from './lib/scene.svelte';
  import { toast, toasts } from './lib/toast.svelte';
  import { view } from './lib/view.svelte';
  import { weather } from './lib/weather.svelte';
  import CameraRail from './ui/CameraRail.svelte';
  import Header from './ui/Header.svelte';
  import Stick from './ui/Stick.svelte';
  import WeatherNote from './ui/WeatherNote.svelte';
  import Welcome from './ui/Welcome.svelte';
  import Box from './pages/Box.svelte';
  import FireworkPage from './pages/Firework.svelte';
  import Home from './pages/Home.svelte';
  import ShowEditor from './pages/ShowEditor.svelte';
  import Studio from './pages/Studio.svelte';
  import UserPage from './pages/User.svelte';

  let canvas: HTMLCanvasElement;
  const route = $derived(router.route);
  const hasPanel = $derived(['studio', 'edit', 'box', 'show'].includes(route.page));

  // 還沒選過場景就說明一次。這場秀已經指定城市，或正在觀賞時不打擾
  const welcome = $derived(!scene.mine && !scene.fixed && !scene.edit && !(route.page === 'user' && view.playing));

  $effect(() => void view.start(canvas));
  $effect(() => {
    void view.stage?.setPlace(scene.current).then((ok) => ok || toast(t('scene.failed'), true));
  });
  $effect(() => {
    if (!view.stage) return;
    const { current, live } = scene;
    return untrack(() => weather.follow(current, live));
  });
  $effect(() => {
    void route;
    view.immersive = false;
  });

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && view.immersive) view.immersive = false;
  }
</script>

<svelte:window {onkeydown} />

<canvas bind:this={canvas} class={{ ready: view.stage }} aria-label={t('sky')}></canvas>

{#if view.failed}
  <p class="failed" role="alert">{t('webgl')}</p>
{/if}

<!-- 用 visibility 隱藏而不卸載，回來時編輯狀態還在 -->
<div class={['ui', { hidden: view.immersive }]}>
  <Header />
  {#if route.page === 'home'}
    <Home />
  {:else if route.page === 'studio'}
    <Studio />
  {:else if route.page === 'edit'}
    {#key route.id}<Studio id={route.id} />{/key}
  {:else if route.page === 'box'}
    <Box />
  {:else if route.page === 'show'}
    <ShowEditor />
  {:else if route.page === 'firework'}
    {#key route.id}<FireworkPage id={route.id} />{/key}
  {:else if route.page === 'user'}
    {#key route.id}<UserPage id={route.id} />{/key}
  {:else}
    <section class="panel missing">
      <div class="scroll">
        <h1>{t('h.missing')}</h1>
        <p class="soft">{t('missing.text')}</p>
        <a class="btn main" href="/">{t('back')}</a>
      </div>
    </section>
  {/if}
  <CameraRail />
  <WeatherNote />
  {#if view.stage && welcome}<Welcome />{/if}
</div>

{#if view.mode === 'fly'}<Stick lifted={hasPanel && !view.immersive} />{/if}
{#if view.immersive}
  <button class="btn back" onclick={() => (view.immersive = false)} aria-label={t('cam.unwide')}><Shrink size={20} /></button>
{/if}

<div class="toasts" role="status">
  {#each toasts as t (t.id)}
    <p class={{ bad: t.bad }} in:fly={{ y: 20, duration: 250 }} out:fly={{ y: -10, duration: 150 }}>{t.text}</p>
  {/each}
</div>

<style>
  canvas {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    touch-action: none;
    cursor: grab;
    transition: opacity 0.8s;
  }
  canvas.ready {
    opacity: 1;
  }
  canvas:active {
    cursor: grabbing;
  }
  .ui {
    position: fixed;
    inset: 0;
    pointer-events: none;
    transition: opacity 0.3s, visibility 0.3s;
  }
  .ui > :global(*) {
    pointer-events: auto;
  }
  .ui > :global(header) {
    pointer-events: none;
  }
  .hidden {
    opacity: 0;
    visibility: hidden;
  }
  .back {
    position: fixed;
    top: 12px;
    right: 14px;
    width: 44px;
    padding: 0;
    opacity: 0.6;
  }
  .back:hover {
    opacity: 1;
  }
  .missing {
    bottom: auto;
    height: auto;
  }
  .missing .scroll {
    display: grid;
    gap: 14px;
  }
  .failed {
    position: fixed;
    z-index: 5;
    top: var(--head);
    left: 50%;
    max-width: 90vw;
    padding: 12px 18px;
    translate: -50% 0;
    border-radius: 8px;
    background: var(--red);
  }
  .toasts {
    position: fixed;
    z-index: 10;
    top: 68px;
    left: 50%;
    display: grid;
    justify-items: center;
    gap: 6px;
    width: max-content;
    max-width: 86vw;
    translate: -50% 0;
    pointer-events: none;
  }
  .toasts p {
    padding: 10px 18px;
    border-radius: 8px;
    background: var(--gold);
    color: var(--ink);
    font-weight: 600;
  }
  .toasts .bad {
    background: var(--red);
    color: #fff;
  }
</style>
