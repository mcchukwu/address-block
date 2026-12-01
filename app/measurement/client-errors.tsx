import { useEffect } from "react";
import { reportClientError } from "./report-client-error";

export function ClientErrors() {
  useEffect(() => {
    function onError(event: ErrorEvent): void {
      reportClientError(event.message, "error");
    }
    function onRejection(event: PromiseRejectionEvent): void {
      const reason: unknown = event.reason;
      reportClientError(
        reason instanceof Error ? reason.message : String(reason),
        "rejection",
      );
    }

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return null;
}
