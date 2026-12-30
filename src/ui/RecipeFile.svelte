<script lang="ts">
  import Copy from '@lucide/svelte/icons/copy';
  import Download from '@lucide/svelte/icons/download';
  import Upload from '@lucide/svelte/icons/upload';
  import { exportFile, importFile, type Issue } from '../../shared/file';
  import { cleanName, type Recipe } from '../../shared/recipe';
  import { t } from '../lib/i18n.svelte';
  import { toast } from '../lib/toast.svelte';

  let { name, recipe, onload }: { name: string; recipe: Recipe; onload: (name: string, recipe: Recipe) => void } = $props();
  const MAX = 256 * 1024;

  let before = $state.raw<{ name: string; recipe: Recipe } | null>(null);
  let error = $state.raw<Issue | 'tooBig' | null>(null);
  let notes = $state.raw<Issue[]>([]);
  let over = $state(false);
  let input: HTMLInputElement;

  const text = () => exportFile(cleanName(name) || t('file.untitled'), $state.snapshot(recipe) as Recipe);

  function download() {
    const url = URL.createObjectURL(new Blob([text()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(cleanName(name) || 'firework').replace(/[\\/:*?"<>|]/g, '_')}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(text());
      toast(t('file.copied'));
    } catch {
      toast(t('file.noCopy'), true);
    }
  }

  function read(source: string) {
    const result = importFile(source);
    if (!result.ok) {
      error = result.error;
      notes = [];
      return;
    }
    before = { name, recipe: $state.snapshot(recipe) as Recipe };
    error = null;
    notes = result.notes;
    onload(result.name || name, result.recipe);
    toast(t('file.done'));
  }
  async function open(file?: File) {
    if (!file) return;
    if (file.size > MAX) return void (error = 'tooBig');
    read(await file.text());
  }
  function paste(e: ClipboardEvent) {
    e.preventDefault();
    const source = e.clipboardData?.getData('text') ?? '';
    if (source.length > MAX) error = 'tooBig';
    else read(source);
  }
  function undo() {
    if (!before) return;
    onload(before.name, before.recipe);
    before = null;
    notes = [];
  }
</script>

<section
  class={{ over }}
  aria-label={t('file')}
  ondragover={(e) => { e.preventDefault(); over = true; }}
  ondragleave={() => (over = false)}
  ondrop={(e) => { e.preventDefault(); over = false; void open(e.dataTransfer?.files[0]); }}
>
  <p class="soft">{t('file.text')}</p>
  <div class="row">
    <button class="btn" onclick={copy}><Copy size={18} />{t('file.copy')}</button>
    <button class="btn" onclick={download}><Download size={18} />{t('file.download')}</button>
    <button class="btn" onclick={() => input.click()}><Upload size={18} />{t('file.open')}</button>
  </div>
  <input bind:this={input} type="file" accept=".json,application/json,text/plain" hidden onchange={() => { void open(input.files?.[0]); input.value = ''; }} />
  <!-- 貼上就立即匯入，欄位本身不保留內容 -->
  <input class="field" placeholder={t('file.paste')} aria-label={t('file.paste')} value="" onpaste={paste} oninput={(e) => (e.currentTarget.value = '')} />
  {#if error}<p class="error" role="alert">{error === 'tooBig' ? t('file.tooBig') : t(`issue.${error.code}`, error)}</p>{/if}
  {#if notes.length}<ul class="soft">{#each notes as n}<li>{t(`issue.${n.code}`, n)}</li>{/each}</ul>{/if}
  {#if before && !error}<button class="btn quiet" onclick={undo}>{t('file.undo')}</button>{/if}
</section>

<style>
  section {
    display: grid;
    gap: 10px;
    padding: 14px;
    border-radius: 9px;
    background: var(--ink-2);
    font-size: 0.9rem;
  }
  .over {
    outline: 2px dashed var(--gold);
    outline-offset: -2px;
  }
  .row {
    display: grid;
    grid-template-columns: 1fr 1fr 1.35fr;
    gap: 6px;
  }
  .row .btn {
    padding: 0 8px;
  }
  .error {
    padding: 8px 12px;
    border-radius: 7px;
    background: var(--red);
    color: #fff;
  }
  ul {
    margin: 0;
    padding-left: 1.2em;
  }
</style>
