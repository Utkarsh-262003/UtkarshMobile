/** Theme lives on <html data-theme> and in localStorage("um-theme"). */
export const THEME_KEY = "um-theme";

/**
 * Inline script for <head>: sets the theme before first paint (no flash).
 * `?theme=dark|light` in the URL overrides and is remembered (handy for demos and tests).
 */
export const THEME_SCRIPT = `(function(){try{var k='${THEME_KEY}',d=document.documentElement,q=new URLSearchParams(location.search).get('theme'),t=localStorage.getItem(k);if(q==='dark'||q==='light'){t=q;localStorage.setItem(k,q)}if(t!=='dark'&&t!=='light'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}d.dataset.theme=t}catch(e){document.documentElement.dataset.theme='light'}})();`;

/** Opens the chat assistant from anywhere, optionally asking a question. */
export function openAssistant(question?: string) {
  window.dispatchEvent(new CustomEvent("um:assistant", { detail: { question } }));
}
