<script lang="ts">
  import Bird from '@lucide/svelte/icons/bird';
  import Film from '@lucide/svelte/icons/video';
  import Shore from '@lucide/svelte/icons/tent-tree';
  import Tune from '@lucide/svelte/icons/sliders-horizontal';
  import Expand from '@lucide/svelte/icons/maximize';
  import type { CameraMode } from '../engine/camera';
  import { t } from '../lib/i18n.svelte';
  import { view } from '../lib/view.svelte';
  import type { Key } from '../locales';
  import Slider from './Slider.svelte';

  const touch = matchMedia('(pointer: coarse)').matches;
  const modes = [
    { id: 'shore', icon: Shore, hint: touch ? 'cam.shore.touch' : 'cam.shore.mouse' },
    { id: 'fly', icon: Bird, hint: touch ? 'cam.fly.touch' : 'cam.fly.mouse' },
    { id: 'film', icon: Film, hint: 'cam.film.hint' },
  ] as const satisfies { id: CameraMode; icon: typeof Bird; hint: Key }[];
  let open = $state(false);
  let hint = $state<Key | ''>('');
  let timer = 0;

  function pick(m: (typeof modes)[number]) {
    view.stage?.rig.setMode(m.id);
    hint = m.hint;
    clearTimeout(timer);
    timer = window.setTimeout(() => (hint = ''), 4500);
  }
</script>

<div class="rail" role="group" aria-label={t('cam')}>
  {#each modes as m (m.id)}
    <button aria-pressed={view.mode === m.id} onclick={() => pick(m)}><m.icon size={20} />{t(`cam.${m.id}`)}</button>
  {/each}
  <hr />
  <button aria-expanded={open} onclick={() => (open = !open)}><Tune size={20} />{t('cam.tune')}</button>
  <button onclick={() => (view.immersive = true)}><Expand size={20} />{t('cam.wide')}</button>

  {#if open}
    <div class="pop">
      <Slider label={t('cam.fov')} range={[25, 100, 1]} unit="°" bind:value={() => view.fov, (v) => view.stage && (view.stage.rig.fov = v)} />
      <Slider
        label={t('cam.speed')}
        range={[0.1, 1.5, 0.05]}
        format={(v) => `${Math.round(v * 100)}%`}
        bind:value={() => view.rate, (v) => view.stage && (view.stage.timeline.rate = v)}
      />
      <Slider
        label={t('cam.volume')}
        range={[0, 1, 0.05]}
        format={(v) => (v ? `${Math.round(v * 100)}%` : t('cam.muted'))}
        bind:value={() => view.volume, (v) => view.setVolume(v)}
      />
    </div>
  {/if}
</div>
{#if hint}<p class="hint on-sky" role="status">{t(hint)}</p>{/if}

<style>
  .rail {
    position: absolute;
    z-index: 3;
    top: calc(var(--head) + 4px);
    right: 14px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    width: 64px;
    padding: 5px;
    border-radius: 12px;
    background: var(--ink);
  }
  hr {
    width: 60%;
    margin: 4px auto;
    border: 0;
    border-top: 1px solid var(--line);
  }
  button {
    display: grid;
    justify-items: center;
    gap: 2px;
    padding: 7px 0 5px;
    border: 0;
    border-radius: 8px;
    background: none;
    color: var(--soft);
    font-size: 0.75rem;
    font-weight: 600;
    touch-action: manipulation;
    transition: background 0.15s, color 0.15s, scale 0.25s var(--ease);
  }
  button:hover {
    background: var(--ink-2);
    color: var(--text);
  }
  button:active {
    scale: 0.92;
  }
  button[aria-pressed='true'] {
    background: var(--gold);
    color: var(--ink);
  }
  .pop {
    position: absolute;
    top: 0;
    right: calc(100% + 8px);
    display: grid;
    gap: 8px;
    width: 230px;
    padding: 14px 16px 8px;
    border-radius: 12px;
    background: var(--ink);
  }
  .hint {
    position: absolute;
    z-index: 2;
    top: calc(var(--head) + 14px);
    right: 96px;
    max-width: 60vw;
    font-weight: 600;
    text-align: right;
    pointer-events: none;
  }
  @media (max-width: 760px) {
    .rail {
      right: 6px;
      width: 54px;
      padding: 3px;
      gap: 0;
    }
    button {
      padding: 5px 0 3px;
      min-height: 44px;
      font-size: 0.7rem;
    }
    hr {
      margin: 2px auto;
    }
    .hint {
      right: 70px;
    }
  }
</style>
