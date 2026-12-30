<script lang="ts">
  import { game } from '../lib/game.svelte';
  import { t } from '../lib/i18n.svelte';
  let { title, text }: { title: string; text: string } = $props();
</script>

<section class="panel gate">
  <div class="scroll">
    <h1>{title}</h1>
    {#if game.status === 'loading'}
      <p class="soft">{t('login.checking')}</p>
    {:else}
      <p class="soft">{text}</p>
      <button class="btn main" onclick={() => game.signIn()} disabled={game.signingIn}>
        {t(game.signingIn ? 'login.busy' : 'login.google')}
      </button>
      <a class="btn" href="/studio">{t('login.later')}</a>
    {/if}
  </div>
</section>

<style>
  .gate {
    bottom: auto;
    height: auto;
  }
  .scroll {
    display: grid;
    gap: 14px;
  }
  @media (max-width: 760px) {
    .gate {
      bottom: 0;
      padding-bottom: env(safe-area-inset-bottom);
    }
  }
</style>
