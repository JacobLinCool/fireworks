<script lang="ts">
  import { fade } from 'svelte/transition';
  import { t } from '../lib/i18n.svelte';
  import { weather } from '../lib/weather.svelte';
</script>

<!-- 顯示天氣的地方必須附上資料來源的連結 -->
{#if weather.now && weather.sort}
  <p class="on-sky" transition:fade={{ duration: 300 }}>
    {t(`weather.${weather.sort}`)} <span class="num">{weather.clock}</span>
    <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" title="Weather data by Open-Meteo.com" aria-label="Weather data by Open-Meteo.com">Open-Meteo</a>
  </p>
{/if}

<style>
  p {
    position: absolute;
    z-index: 2;
    right: 16px;
    bottom: max(8px, env(safe-area-inset-bottom));
    /* 底部有面板或播放列（標為 --floor）時，停在它的上方 */
    bottom: anchor(--floor top, max(8px, env(safe-area-inset-bottom)));
    margin: 0 0 6px;
    font-size: 0.8rem;
    font-weight: 600;
    text-align: right;
  }
  a {
    margin-left: 6px;
    color: var(--soft);
    font-weight: 400;
  }
  /* 手機的面板上緣會碰到鏡頭選單的底部 */
  @media (max-width: 760px) {
    :global(.ui:has(> .panel)) > p {
      right: 70px;
    }
  }
  /* 編排面板很高，視窗較矮時同樣會碰到選單 */
  @media (min-width: 761px) {
    :global(.ui:has(> .dock)) > p {
      right: 90px;
    }
  }
  /* 橫放的手機：避開右側的鏡頭選單 */
  @media (max-height: 480px) {
    p {
      right: 90px;
    }
  }
</style>
