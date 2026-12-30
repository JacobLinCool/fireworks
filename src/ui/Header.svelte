<script lang="ts">
  import Box from '@lucide/svelte/icons/package-open';
  import Flask from '@lucide/svelte/icons/flask-conical';
  import Clapper from '@lucide/svelte/icons/clapperboard';
  import { game } from '../lib/game.svelte';
  import { router } from '../lib/router.svelte';

  const links = [
    { href: '/studio', text: '工坊', icon: Flask, pages: ['studio', 'edit'] },
    { href: '/box', text: '煙火箱', icon: Box, pages: ['box'] },
    { href: '/show', text: '編排', icon: Clapper, pages: ['show'] },
  ];
</script>

<header>
  <a class="logo" href="/">放煙火</a>
  <nav>
    {#each links as { href, text, icon: Icon, pages } (href)}
      <a {href} aria-current={pages.includes(router.route.page) ? 'page' : undefined}><Icon size={18} /><span>{text}</span></a>
    {/each}
  </nav>
  {#if game.status === 'out'}
    <button class="btn login" onclick={() => game.signIn()} disabled={game.signingIn}>
      {game.signingIn ? '登入中' : '登入'}
    </button>
  {/if}
</header>

<style>
  header {
    position: absolute;
    z-index: 3;
    inset: 0 0 auto;
    display: flex;
    align-items: center;
    gap: 22px;
    height: var(--head);
    padding: 0 14px 0 22px;
    pointer-events: none;
  }
  header > * {
    pointer-events: auto;
  }
  .logo {
    font: 400 1.45rem/1 var(--display);
    text-decoration: none;
  }
  nav {
    display: flex;
    gap: 2px;
  }
  nav a {
    display: flex;
    align-items: center;
    gap: 7px;
    height: 44px;
    padding: 0 13px;
    border-radius: 7px;
    font-weight: 600;
    text-decoration: none;
    transition: background 0.15s;
  }
  nav a:hover {
    background: rgb(26 39 89 / 0.75);
  }
  nav a[aria-current] {
    background: var(--gold);
    color: var(--ink);
  }
  .login {
    margin-left: auto;
  }
  @media (max-width: 760px) {
    header {
      gap: 8px;
      padding: 0 8px 0 14px;
    }
    .logo {
      font-size: 1.15rem;
    }
    nav a {
      gap: 5px;
      padding: 0 9px;
      font-size: 0.88rem;
    }
    nav a :global(svg) {
      display: none;
    }
    .login {
      padding: 0 12px;
    }
  }
</style>
