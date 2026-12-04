// Voyage intro — homepage gateway only. No dependencies.
// The overlay is displayed by the <html> class set inline in index.html,
// so it never blocks the page when JS is unavailable or the session is done.
(() => {
    const root = document.documentElement;
    const intro = document.getElementById('bloomIntro');
    const button = intro?.querySelector('.bloom-enter');
    const replayBtn = document.getElementById('replayIntroBtn');
    if (!intro || !button) {
        root.classList.remove('bloom-open');
        return;
    }

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const background = ['personal-navbar', 'main-content']
        .map(id => document.getElementById(id))
        .filter(Boolean);

    let leaving = false;
    let leaveTimer = 0;

    const activateGate = ({ focusIntro = true } = {}) => {
        clearTimeout(leaveTimer);
        leaving = false;
        intro.hidden = false;
        intro.classList.remove('is-leaving');
        root.classList.remove('bloom-skip');
        root.classList.add('bloom-open');
        background.forEach(el => el.setAttribute('inert', ''));
        if (focusIntro) {
            // Force animation restart when replayed.
            void intro.offsetWidth;
            intro.focus({ preventScroll: true });
        }
    };

    const finish = () => {
        leaving = false;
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
        // 2.0s dolly + 0.85s veil dissolve (~2.15s total). Reduced motion: 0.65s fade.
        leaveTimer = setTimeout(finish, reduceMotion.matches ? 700 : 2150);
    };

    if (root.classList.contains('bloom-open')) {
        activateGate();
    }

    button.addEventListener('click', enter);
    document.addEventListener('keydown', event => {
        if (!root.classList.contains('bloom-open') || leaving) return;
        // Escape dismisses; Enter/Space step in even before the button is reached.
        if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
            event.preventDefault();
            enter();
        }
    });

    if (replayBtn) {
        replayBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'auto' });
            activateGate();
        });
    }
})();
