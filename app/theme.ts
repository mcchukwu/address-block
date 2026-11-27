import { STORE_KEY, THEME_STORAGE_KEY } from "./storage-keys";

export { THEME_STORAGE_KEY } from "./storage-keys";

export const themeInitScript = `(function(){var theme=null;try{var legacy=localStorage.getItem("${THEME_STORAGE_KEY}");if(legacy==="light"||legacy==="dark"){theme=legacy;}}catch(error){}if(theme===null){try{var raw=localStorage.getItem("${STORE_KEY}");if(raw){var saved=JSON.parse(raw);var value=saved&&saved.state&&saved.state.settings&&saved.state.settings.theme;if(value==="light"||value==="dark"||value==="system"){theme=value;}}}catch(error){}}var dark=theme==="dark"||((theme===null||theme==="system")&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",dark);})();`;
