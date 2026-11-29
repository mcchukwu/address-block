(function () {
  "use strict";

  var script = document.currentScript;
  if (!script || !script.src) {
    return;
  }

  var widgetOrigin = new URL(script.src, document.baseURI).origin;
  var parentOrigin = window.location.origin;
  var target = script.getAttribute("data-target")
    ? document.querySelector(script.getAttribute("data-target"))
    : null;
  var container =
    (script.getAttribute("data-container")
      ? document.querySelector(script.getAttribute("data-container"))
      : null) || script.parentNode;

  if (!container) {
    return;
  }

  var iframe = document.createElement("iframe");
  iframe.src =
    widgetOrigin +
    "/embed?origin=" +
    encodeURIComponent(parentOrigin);
  iframe.title = script.getAttribute("data-title") || "Address picker";
  iframe.loading = "lazy";
  iframe.setAttribute("data-address-block-embed", "");
  iframe.style.width = script.getAttribute("data-width") || "100%";
  iframe.style.height = script.getAttribute("data-height") || "480px";
  iframe.style.border = "0";
  container.appendChild(iframe);

  function isAddressMessage(value) {
    return Boolean(
      value &&
        typeof value === "object" &&
        value.type === "address-block:selected" &&
        typeof value.address === "string" &&
        /^[a-z]+(?:\.[a-z]+){3}$/.test(value.address) &&
        typeof value.cell === "string" &&
        /^\d+:\d+$/.test(value.cell),
    );
  }

  window.addEventListener("message", function (event) {
    if (event.origin !== widgetOrigin) {
      return;
    }
    if (event.source !== iframe.contentWindow) {
      return;
    }
    if (!isAddressMessage(event.data)) {
      return;
    }
    if (target) {
      target.value = event.data.address;
      target.dispatchEvent(new Event("input", { bubbles: true }));
    }
    container.dispatchEvent(
      new CustomEvent(
        script.getAttribute("data-event") || "address-block:change",
        { detail: event.data, bubbles: true },
      ),
    );
  });
})();
