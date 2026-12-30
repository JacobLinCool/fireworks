<script lang="ts">
  import Pin from '@lucide/svelte/icons/map-pin';
  import { fly } from 'svelte/transition';
  import { t } from '../lib/i18n.svelte';
  import { scene } from '../lib/scene.svelte';
</script>

<!-- 先說明用途，按下按鈕後瀏覽器才會詢問權限 -->
<section aria-labelledby="welcome" transition:fly={{ y: -16, duration: 350 }}>
  <h2 id="welcome">{t('h.scene')}</h2>
  <p>{t('scene.text')}</p>
  <div>
    <button class="btn main" onclick={() => scene.locate()} disabled={scene.locating}><Pin size={18} />{t(scene.locating ? 'scene.locating' : 'scene.allow')}</button>
    <button class="btn quiet" onclick={() => scene.choose('lake')}>{t('scene.skip')}</button>
  </div>
</section>

<style>
  section {
    position: absolute;
    z-index: 4;
    top: calc(var(--head) + 4px);
    left: 50%;
    display: grid;
    gap: 8px;
    width: min(430px, calc(100vw - 200px));
    padding: 16px 18px 12px;
    translate: -50% 0;
    border-radius: 12px;
    background: var(--ink);
  }
  p {
    color: var(--soft);
  }
  div {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-top: 4px;
  }
  @media (max-width: 760px) {
    section {
      left: 8px;
      width: calc(100vw - 76px);
      padding: 14px 14px 8px;
      translate: none;
    }
    .btn {
      padding: 0 11px;
    }
  }
</style>
