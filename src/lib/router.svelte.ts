export type Route =
  | { page: 'home' | 'studio' | 'box' | 'show' | 'missing' }
  | { page: 'edit' | 'firework' | 'user'; id: string };

function parse(path: string): Route {
  const [a, b, c] = path.split('/').filter(Boolean);
  if (!a) return { page: 'home' };
  if (c) return { page: 'missing' };
  if (a === 'studio') return b ? { page: 'edit', id: b } : { page: 'studio' };
  if ((a === 'firework' || a === 'user') && b) return { page: a, id: b };
  if ((a === 'box' || a === 'show') && !b) return { page: a };
  return { page: 'missing' };
}

class Router {
  route = $state.raw<Route>(parse(location.pathname));

  start() {
    addEventListener('popstate', () => (this.route = parse(location.pathname)));
    // 站內連結都是一般的 <a>，在這裡攔截成不換頁的導覽
    addEventListener('click', (e) => {
      const a = (e.target as Element).closest?.('a');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target || a.origin !== location.origin) return;
      e.preventDefault();
      this.go(a.pathname);
    });
  }

  go(path: string, replace = false) {
    if (path !== location.pathname) history[replace ? 'replaceState' : 'pushState'](null, '', path);
    this.route = parse(path);
  }
}

export const router = new Router();
