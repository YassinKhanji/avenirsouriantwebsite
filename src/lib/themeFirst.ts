export const THEME_KEY = 'as_theme', DARK = '(prefers-color-scheme: dark)';
/** Runs in the page's head, before anything is drawn, so a dark page never flashes white. It also follows the device while the page is open. */
export const THEME_FIRST = `(function(){var m=matchMedia('${DARK}');function f(){var c=null;try{c=localStorage.getItem('${THEME_KEY}')}catch(e){}document.documentElement.dataset.theme=c==='dark'||(c!=='light'&&m.matches)?'dark':'light';dispatchEvent(new Event('themechange'))}f();m.addEventListener('change',f)})()`;
