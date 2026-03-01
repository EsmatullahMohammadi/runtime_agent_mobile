export function setupErrorLogging() {
  if (typeof window !== "undefined") {
    window.onerror = (msg, url, lineNo, colNo, error) => {
      if (error && error.stack) {
        console.log("error====================>", error.stack);
        sendRuntimeError(String(error.stack));
      }
    };
  }
}

function sendRuntimeError(error: string) {
  console.log("error====================>", error);
  if (window.parent) {
    window.parent.postMessage(
      { type: "RUN_TIME_ERROR", payload: { error } },
      "*",
    );
  }
}

(window as any).setupErrorLogging = setupErrorLogging;
