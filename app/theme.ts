export const THEME_STORAGE_KEY = "address-block:theme";

export const themeInitScript = `(function(){var stored=null;try{stored=localStorage.getItem("${THEME_STORAGE_KEY}");}catch(error){}var dark=stored==="dark"||(stored!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",dark);})();`;
