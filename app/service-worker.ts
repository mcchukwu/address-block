const registerScript = `if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(function () {});
}`;

/** Registers the shell worker in production only. */
export const serviceWorkerInitScript = import.meta.env.PROD
  ? registerScript
  : "";
