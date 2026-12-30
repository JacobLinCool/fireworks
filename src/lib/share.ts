import { toast } from './toast.svelte';

export async function share(path: string, title: string) {
  const url = location.origin + path;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title, url });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast('連結已複製，貼給朋友吧');
  } catch {
    prompt('複製這個連結', url);
  }
}
