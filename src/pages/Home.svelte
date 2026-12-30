<script lang="ts">
  import { game } from '../lib/game.svelte';
  import { t } from '../lib/i18n.svelte';
  import { compose, PRESETS, toLaunches } from '../lib/presets';
  import { view } from '../lib/view.svelte';

  const recipes = PRESETS.map((p) => p.recipe);

  $effect(() => {
    const stage = view.stage;
    if (!stage) return;
    view.reset({ y: 0.25 });
    let round = 1;
    const play = () => {
      stage.timeline.seek(0);
      stage.timeline.set(toLaunches(compose(recipes, round++), recipes));
    };
    play();
    stage.timeline.onEnd = play;
    stage.rig.frame([0, 78, 0], 390, 0.16);
    stage.onTap = (x, z) =>
      stage.timeline.add({ t: stage.timeline.time, recipe: recipes[Math.floor(Math.random() * recipes.length)]!, x, z });
  });
</script>

<main>
  <h1 class="on-sky">{t('h.home')}</h1>
  <p class="on-sky">{t('home.text')}</p>
  <div>
    <a class="btn main big" href="/studio">{t('home.make')}</a>
    {#if game.me}<a class="btn big" href="/user/{game.me.id}">{t('home.show')}</a>{/if}
  </div>
</main>

<style>
  main {
    position: absolute;
    right: 20px;
    left: clamp(20px, 4vw, 64px);
    bottom: clamp(28px, 6vh, 64px);
    max-width: 900px;
  }
  main,
  h1,
  p {
    pointer-events: none !important;
  }
  h1 {
    font-size: clamp(2.5rem, 6vw, 5rem);
    line-height: 1.08;
    white-space: pre-line;
  }
  p {
    max-width: 29em;
    margin: 16px 0 22px;
    font-size: 1.05rem;
  }
  div {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  a {
    pointer-events: auto;
  }
</style>
