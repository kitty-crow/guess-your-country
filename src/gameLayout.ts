export { render2Frag, type Markup } from './reactHelpers.tsx';

// Compact only the primary interaction when its natural height exceeds the viewport.
export function bindGameLayout(container: HTMLElement): () => void {
    const page = document.documentElement;
    const header = document.querySelector<HTMLElement>('[data-pages-header]');
    const fit = (): void => {
        const stage = container.querySelector<HTMLElement>('.game-stage');
        page.classList.toggle('game-active', stage !== null);
        const headerHeight = header === null ? 0 : header.getBoundingClientRect().height;
        page.style.setProperty('--game-header-height', `${headerHeight}px`);
        if (stage === null || document.activeElement instanceof HTMLTextAreaElement) return;
        stage.classList.remove('game-compact');
        const visual = window.visualViewport;
        const viewport = visual === null ? window.innerHeight : visual.height;
        const available = viewport - headerHeight - 32;
        stage.classList.toggle('game-compact', stage.getBoundingClientRect().height > available);
    };
    window.addEventListener('resize', fit);
    const visual = window.visualViewport;
    if (visual !== null) visual.addEventListener('resize', fit);
    if (header !== null) new ResizeObserver(fit).observe(header);
    container.addEventListener('focusout', () => requestAnimationFrame(fit));
    return fit;
}
