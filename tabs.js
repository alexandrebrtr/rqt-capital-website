// The three files of the Firm page share one window. Without this script, they are one under the other
(() => {
    const files = document.querySelector('.files'), pages = [...files.children], tabs = document.createElement('div');
    tabs.className = 'tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Files');
    const open = chosen => pages.forEach((page, i) => {
        page.classList.toggle('open', i === chosen);
        tabs.children[i].setAttribute('aria-selected', i === chosen);
        tabs.children[i].tabIndex = i === chosen ? 0 : -1;
    });
    pages.forEach((page, i) => {
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.id = `file-${i}`;
        const [name, ending] = page.querySelector('b').textContent.split('.');
        const extension = document.createElement('span');
        extension.textContent = `.${ending}`;
        tab.append(name, extension);
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-controls', page.id = `code-${i}`);
        page.setAttribute('role', 'tabpanel');
        page.setAttribute('aria-labelledby', tab.id);
        tab.addEventListener('click', () => open(i));
        tabs.append(tab);
    });
    tabs.addEventListener('keydown', event => {
        const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        if (!by) return;
        const next = (pages.findIndex(page => page.classList.contains('open')) + by + pages.length) % pages.length;
        open(next);
        tabs.children[next].focus();
    });
    files.before(tabs);
    open(0);
})();
