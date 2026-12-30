<script lang="ts">
  import Copy from '@lucide/svelte/icons/copy';
  import Download from '@lucide/svelte/icons/download';
  import Upload from '@lucide/svelte/icons/upload';
  import { exportFile, importFile } from '../../shared/file';
  import { cleanName, type Recipe } from '../../shared/recipe';
  import { toast } from '../lib/toast.svelte';

  let { name, recipe, onload }: { name: string; recipe: Recipe; onload: (name: string, recipe: Recipe) => void } = $props();
  const MAX = 256 * 1024;

  let before = $state.raw<{ name: string; recipe: Recipe } | null>(null);
  let error = $state('');
  let notes = $state.raw<string[]>([]);
  let over = $state(false);
  let input: HTMLInputElement;

  const text = () => exportFile(cleanName(name) || '未命名', $state.snapshot(recipe) as Recipe);

  function download() {
    const url = URL.createObjectURL(new Blob([text()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(cleanName(name) || '煙火').replace(/[\\/:*?"<>|]/g, '_')}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(text());
      toast('已複製，貼給你的 AI 助理吧');
    } catch {
      toast('瀏覽器不允許複製，請改用下載', true);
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
    error = '';
    notes = result.notes;
    onload(result.name || name, result.recipe);
    toast('匯入完成');
  }
  async function open(file?: File) {
    if (!file) return;
    if (file.size > MAX) return void (error = '檔案太大，不像是煙火設定檔');
    read(await file.text());
  }
  function paste(e: ClipboardEvent) {
    e.preventDefault();
    const source = e.clipboardData?.getData('text') ?? '';
    if (source.length > MAX) error = '內容太長，不像是煙火設定檔';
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
  aria-label="設定檔"
  ondragover={(e) => { e.preventDefault(); over = true; }}
  ondragleave={() => (over = false)}
  ondrop={(e) => { e.preventDefault(); over = false; void open(e.dataTransfer?.files[0]); }}
>
  <p class="soft">匯出的 JSON 附有完整的編輯說明，可以直接交給 AI 助理修改，再匯入回來。</p>
  <div class="row">
    <button class="btn" onclick={copy}><Copy size={18} />複製</button>
    <button class="btn" onclick={download}><Download size={18} />下載</button>
    <button class="btn" onclick={() => input.click()}><Upload size={18} />選擇檔案</button>
  </div>
  <input bind:this={input} type="file" accept=".json,application/json,text/plain" hidden onchange={() => { void open(input.files?.[0]); input.value = ''; }} />
  <!-- 貼上就立即匯入，欄位本身不保留內容 -->
  <input class="field" placeholder="或把 JSON 貼在這裡" aria-label="貼上設定檔 JSON" value="" onpaste={paste} oninput={(e) => (e.currentTarget.value = '')} />
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  {#if notes.length}<ul class="soft">{#each notes as n}<li>{n}</li>{/each}</ul>{/if}
  {#if before && !error}<button class="btn quiet" onclick={undo}>還原成匯入前</button>{/if}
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
