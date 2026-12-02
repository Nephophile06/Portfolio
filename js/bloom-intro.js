// Bloom intro — homepage gateway only. No dependencies.
// The overlay is displayed by the <html> class set inline in index.html,
// so it never blocks the page when JS is unavailable or the session is done.
(() => {
    const root = document.documentElement;
    if (!root.classList.contains('bloom-open')) return;

    const intro = document.getElementById('bloomIntro');
    const button = intro?.querySelector('.bloom-enter');
    if (!intro || !button) {
        root.classList.remove('bloom-open');
        return;
    }

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const background = ['personal-navbar', 'main-content']
        .map(id => document.getElementById(id))
        .filter(Boolean);

    // Keep the covered page out of the tab order and off the accessibility tree.
    background.forEach(el => el.setAttribute('inert', ''));
    // Focus the dialog itself (not the button) so no focus ring shows on load.
    // One Tab reaches the button; Enter/Space/click anywhere also enter.
    intro.focus({ preventScroll: true });

    // Warm the petal bitmaps so the release starts without a decode hitch.
    document.querySelectorAll('.bloom-petal, .bloom-focus img').forEach(img => {
        if (typeof img.decode === 'function') img.decode().catch(() => {});
    });

    let leaving = false;

    const finish = () => {
        root.classList.remove('bloom-open');
        root.classList.add('bloom-skip');
        intro.hidden = true;
        intro.classList.remove('is-leaving');
        background.forEach(el => el.removeAttribute('inert'));
    };

    const enter = () => {
        if (leaving) return;
        leaving = true;
        try { sessionStorage.setItem('anika:bloom-seen', '1'); } catch { /* private mode */ }
        intro.classList.add('is-leaving');
        setTimeout(finish, reduceMotion.matches ? 360 : 2150);
    };

    button.addEventListener('click', enter);
    document.addEventListener('keydown', event => {
        if (!root.classList.contains('bloom-open') || leaving) return;
        // Escape dismisses; Enter/Space step in even before the button is reached.
        if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
            event.preventDefault();
            enter();
        }
    });
})();
