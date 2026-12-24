export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "launchpad-theme";

/**
 * Inlined in <head>. Uses the saved choice, or the system setting when there is
 * none. Keep in sync with resolveTheme in theme-toggle.tsx.
 */
export const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem("${THEME_STORAGE_KEY}")}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("data-theme",t)})()`;
