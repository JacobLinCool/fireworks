<script lang="ts">
  import Box from '@lucide/svelte/icons/package-open';
  import Flask from '@lucide/svelte/icons/flask-conical';
  import Clapper from '@lucide/svelte/icons/clapperboard';
  import Globe from '@lucide/svelte/icons/languages';
  import { game } from '../lib/game.svelte';
  import { i18n, t } from '../lib/i18n.svelte';
  import { router } from '../lib/router.svelte';
  import { LANGUAGES, type Language } from '../locales';

  const links = [
    { href: '/studio', text: 'nav.studio', icon: Flask, pages: ['studio', 'edit'] },
    { href: '/box', text: 'nav.box', icon: Box, pages: ['box'] },
    { href: '/show', text: 'nav.show', icon: Clapper, pages: ['show'] },
  ] as const;
</script>

<header>
  <a class="logo" href="/"><img src="/favicon.svg" alt="" width="28" height="28" /><span>{t('h.app')}</span></a>
  <nav>
    {#each links as { href, text, icon: Icon, pages } (href)}
      <a {href} aria-current={(pages as readonly string[]).includes(router.route.page) ? 'page' : undefined}><Icon size={18} /><span>{t(text)}</span></a>
    {/each}
  </nav>
  <!-- 透明的原生選單疊在圖示上，手機會開啟系統的選擇器 -->
  <label class="language" title={t('nav.language')}>
    <Globe size={20} />
    <select aria-label={t('nav.language')} value={i18n.language} onchange={(e) => i18n.choose(e.currentTarget.value as Language)}>
      {#each Object.entries(LANGUAGES) as [code, name] (code)}<option value={code} lang={code}>{name}</option>{/each}
    </select>
  </label>
  {#if game.status === 'out'}
    <button class="btn login" onclick={() => game.signIn()} disabled={game.signingIn}>
      {t(game.signingIn ? 'login.busy' : 'login')}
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
    font: var(--display-weight) 1.45rem/1 var(--display);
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
  .logo img {
    display: none;
    border-radius: 6px;
  }
  .language {
    position: relative;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    margin-left: auto;
    border-radius: 7px;
    transition: background 0.15s;
  }
  .language:hover,
  .language:focus-within {
    background: rgb(26 39 89 / 0.75);
  }
  .language:has(:focus-visible) {
    outline: 2px solid var(--gold);
  }
  select {
    position: absolute;
    inset: 0;
    width: 100%;
    opacity: 0;
    cursor: pointer;
  }
  option {
    background: var(--ink);
    color: var(--text);
  }
  .login {
    margin-left: -12px;
    white-space: nowrap;
  }
  @media (max-width: 760px) {
    header {
      gap: 4px;
      padding: 0 8px 0 12px;
    }
    .logo img {
      display: block;
    }
    .logo span {
      display: none;
    }
    nav {
      margin-left: 4px;
    }
    /* 圖示在上、文字在下，長一點的語言也放得下 */
    nav a {
      flex-direction: column;
      justify-content: center;
      gap: 2px;
      min-width: 46px;
      padding: 0 6px;
      font-size: 0.7rem;
      line-height: 1.2;
    }
    .language {
      width: 40px;
    }
    .login {
      margin-left: 0;
      padding: 0 10px;
      font-size: 0.86rem;
    }
  }
</style>
