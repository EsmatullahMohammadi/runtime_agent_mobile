export function initRouteLoader(): void {
  if (typeof window === "undefined") return;

  const sendLoadingEvent = (isLoading: boolean) => {
    window.parent?.document?.dispatchEvent(
      new CustomEvent("NEXT_NAV_LOADING", {
        detail: { loading: isLoading },
      }),
    );
  };

  const normalizePath = (path: string) => {
    let normalized = path.replace(/[0-9a-fA-F\-]{36}/g, ":id");
    normalized = normalized.replace(/\b\d+\b/g, ":id");
    normalized = normalized.replace(/\/+$/, "");
    return normalized || "/";
  };

  const stripCustomerUUID = (path: string) => {
    return path.replace(
      /^\/customer\/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/,
      "",
    );
  };

  let currentUrl =
    normalizePath(stripCustomerUUID(window.location.pathname)) +
    window.location.search;

  const checkRouteChangeComplete = () => {
    const newUrl =
      normalizePath(stripCustomerUUID(window.location.pathname)) +
      window.location.search;

    if (newUrl !== currentUrl) {
      currentUrl = newUrl;
      sendLoadingEvent(false);
    }
  };

  document.addEventListener("click", (e: MouseEvent) => {
    const link = (e.target as HTMLElement)?.closest("a");
    if (!link) return;

    if (!link.href || link.href.startsWith("#") || link.target === "_blank")
      return;

    const linkUrl = new URL(link.href, window.location.origin);

    let targetPath = linkUrl.pathname;

    targetPath = stripCustomerUUID(targetPath);

    const targetFull = normalizePath(targetPath) + linkUrl.search;

    const currentFull =
      normalizePath(stripCustomerUUID(window.location.pathname)) +
      window.location.search;

    if (targetFull !== currentFull) {
      sendLoadingEvent(true);
    }
  });

  const originalPushState = history.pushState;
  history.pushState = function (...args) {
    originalPushState.apply(this, args as any);
    setTimeout(checkRouteChangeComplete, 0);
  };

  const originalReplaceState = history.replaceState;
  history.replaceState = function (...args) {
    originalReplaceState.apply(this, args as any);
    setTimeout(checkRouteChangeComplete, 0);
  };

  window.addEventListener("popstate", () => {
    setTimeout(checkRouteChangeComplete, 0);
  });
}
