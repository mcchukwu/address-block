import { STORE_KEY } from "./storage-keys";

export const themeInitScript = `(function(){var settings=null;try{var raw=localStorage.getItem("${STORE_KEY}");if(raw){var saved=JSON.parse(raw);settings=saved&&saved.state&&saved.state.settings?saved.state.settings:null;}}catch(error){}document.documentElement.classList.toggle("dark",window.matchMedia("(prefers-color-scheme: dark)").matches);if(settings){var motion=settings.motion;if(motion==="system"||motion==="reduced"||motion==="full"){document.documentElement.dataset.motion=motion;}}})();`;
