<script lang="ts">
  import { game } from '../lib/game.svelte';
  let { title, text }: { title: string; text: string } = $props();
</script>

<section class="panel gate">
  <div class="scroll">
    <h1>{title}</h1>
    {#if game.status === 'loading'}
      <p class="soft">正在確認登入狀態</p>
    {:else}
      <p class="soft">{text}</p>
      <button class="btn main" onclick={() => game.signIn()} disabled={game.signingIn}>
        {game.signingIn ? '登入中' : '用 Google 登入'}
      </button>
      <a class="btn" href="/studio">先去工坊玩玩看</a>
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
