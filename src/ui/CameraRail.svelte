<script lang="ts">
  import Bird from '@lucide/svelte/icons/bird';
  import Film from '@lucide/svelte/icons/video';
  import Shore from '@lucide/svelte/icons/tent-tree';
  import Tune from '@lucide/svelte/icons/sliders-horizontal';
  import Landmark from '@lucide/svelte/icons/landmark';
  import Expand from '@lucide/svelte/icons/maximize';
  import { REGIONS, type CityId, type PlaceId, type Region } from '../../shared/places';
  import type { CameraMode } from '../engine/camera';
  import { t } from '../lib/i18n.svelte';
  import { scene } from '../lib/scene.svelte';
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

  const regions = Object.entries(REGIONS).map(([id, cities]) => ({ id: id as Region, cities: Object.keys(cities) as CityId[] }));
  function place(e: Event & { currentTarget: HTMLSelectElement }) {
    const v = e.currentTarget.value;
    if (scene.edit) scene.edit(v as PlaceId);
    else if (v === 'near') {
      e.currentTarget.value = scene.current;
      void scene.locate();
    } else scene.choose(v as PlaceId);
  }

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
  <!-- 看別人的秀時，場景由作者決定，不提供切換 -->
  {#if scene.edit || !scene.fixed}
  <!-- 透明的原生選單疊在按鈕上，手機會開啟系統的選擇器 -->
  <label title={t('scene')}>
    <Landmark size={20} />{t('scene')}
    <select aria-label={t('scene')} value={scene.current} onchange={place}>
      {#if !scene.edit}<option value="near">{t('scene.near')}</option>{/if}
      <option value="lake">{t('place.lake')}</option>
      {#each regions as r (r.id)}
        <optgroup label={t(`region.${r.id}`)}>
          {#each r.cities as id (id)}<option value={id}>{t(`place.${id}`)}</option>{/each}
        </optgroup>
      {/each}
    </select>
  </label>
  {/if}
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
      {#if (scene.edit || !scene.fixed) && scene.current !== 'lake'}
        <label class="live"><input type="checkbox" bind:checked={() => scene.live, (v) => scene.setLive(v)} />{t('weather.live')}</label>
      {/if}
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
  button,
  label {
    position: relative;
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
  select {
    position: absolute;
    inset: 0;
    width: 100%;
    opacity: 0;
    cursor: pointer;
  }
  option,
  optgroup {
    background: var(--ink);
    color: var(--text);
  }
  label:has(:focus-visible) {
    outline: 2px solid var(--gold);
  }
  button:hover,
  label:hover {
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
  .pop .live {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 40px;
    color: var(--text);
    font-size: 0.9rem;
    cursor: pointer;
  }
  .live input {
    width: 20px;
    height: 20px;
    margin: 0;
    accent-color: var(--gold);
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
    button,
    label {
      padding: 4px 0 2px;
      min-height: 42px;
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
