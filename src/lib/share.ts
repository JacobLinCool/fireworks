import { t } from './i18n.svelte';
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
    toast(t('share.copied'));
  } catch {
    prompt(t('share.manual'), url);
  }
}
