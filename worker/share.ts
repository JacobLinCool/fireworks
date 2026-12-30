class Meta {
  constructor(private values: Record<string, string>) {}
  element(el: Element) {
    const value = this.values[el.getAttribute('property') ?? el.getAttribute('name') ?? ''];
    if (value) el.setAttribute('content', value);
  }
}

/** 分享連結的預覽標籤。頁面本身仍是同一份 SPA。 */
export async function sharePage(request: Request, assets: Fetcher, info: { title: string; description: string; data: unknown } | null) {
  const url = new URL(request.url);
  const page = await assets.fetch(new URL('/', url));
  const headers = new Headers({
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': info ? 'public, max-age=0, s-maxage=60, stale-while-revalidate=60' : 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  const res = new Response(page.body, { status: info ? 200 : 404, headers });
  if (!info) return res;
  return new HTMLRewriter()
    .on('title', { element: (el) => void el.setInnerContent(`${info.title} · Fireworks`) })
    .on(
      'meta',
      new Meta({
        'og:title': info.title,
        'og:description': info.description,
        description: info.description,
        'og:url': url.origin + url.pathname,
        'og:image': `${url.origin}/og.png`,
      }),
    )
    // 直接內嵌資料，開啟分享連結時不必再打一次 API
    .on('body', {
      element: (el) =>
        void el.append(
          `<script type="application/json" id="shared-data">${JSON.stringify(info.data).replace(/</g, '\\u003c')}</script>`,
          { html: true },
        ),
    })
    .transform(res);
}
