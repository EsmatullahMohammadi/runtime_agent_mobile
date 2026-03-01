import {
  initDragAndDrop,
  destroyDragAndDrop,
  getDragAndDrop,
} from "./dragAndDrop";

export type WorkingMode = "preview" | "editing";
export type BuiltBy = "craftapp-ai" | "user";

let isInitialized = false;
let workingMode: WorkingMode = "preview";
let currentProjectId: string | null = null;
let projectRef = "";
let originRef = "";
let badgeVisible = false;
let badgeElement: HTMLElement | null = null;
let cleanupHandlers: Array<() => void> = [];

export function initDragAndDropWrapper(config?: {
  projectId?: string;
  builtBy?: BuiltBy;
}): void {
  if (isInitialized) return;
  isInitialized = true;

  const builtBy = config?.builtBy ?? "craftapp-ai";
  if (config?.projectId) {
    projectRef = config.projectId;
  }

  setupSessionStorage();

  setupEventListeners();

  initializeComponents();

  checkBadgeVisibility(builtBy);
}

export function destroyDragAndDropWrapper(): void {
  cleanupHandlers.forEach((cleanup) => cleanup());
  cleanupHandlers.length = 0;

  if (workingMode === "editing") {
    destroyDragAndDrop();
  }

  removeBadge();

  isInitialized = false;
}

export function setWorkingMode(mode: WorkingMode, projectId: string): void {
  workingMode = mode;
  currentProjectId = projectId;

  if (typeof sessionStorage !== "undefined") {
    sessionStorage.setItem("active_project_id", projectId);
    sessionStorage.setItem(`working_mode_${projectId}`, mode);
  }

  if (mode === "editing") {
    destroyDragAndDrop();
    initDragAndDrop();
  } else {
    destroyDragAndDrop();
    document?.querySelector(".resize-handles-overlay")?.remove();
  }
}

export function showBadge(): void {
  if (badgeVisible || typeof document === "undefined") return;
  badgeVisible = true;
  renderBadge();
}

export function hideBadge(): void {
  if (!badgeVisible) return;
  badgeVisible = false;
  removeBadge();
}

export function getWorkingMode(): WorkingMode {
  return workingMode;
}

export function getProjectId(): string | null {
  return currentProjectId;
}

function setupSessionStorage(): void {
  if (typeof window === "undefined" || typeof sessionStorage === "undefined")
    return;

  const storedProjectId = sessionStorage.getItem("active_project_id");
  if (storedProjectId) {
    const storedMode = sessionStorage.getItem(
      `working_mode_${storedProjectId}`,
    ) as WorkingMode | null;
    if (storedMode === "editing" || storedMode === "preview") {
      workingMode = storedMode;
      currentProjectId = storedProjectId;
    }
  }
}

function setupEventListeners(): void {
  if (typeof document === "undefined") return;

  const handleWorkingModeUpdate = (event: Event) => {
    const customEvent = event as CustomEvent<{
      mode: WorkingMode;
      projectId: string;
    }>;
    setWorkingMode(customEvent.detail.mode, customEvent.detail.projectId);
  };

  document.addEventListener(
    "UPDATE_WORKING_MODE",
    handleWorkingModeUpdate as EventListener,
  );
  cleanupHandlers.push(() => {
    document.removeEventListener(
      "UPDATE_WORKING_MODE",
      handleWorkingModeUpdate as EventListener,
    );
  });
}

function initializeComponents(): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  if (workingMode === "editing") {
    initDragAndDrop();
  }
}

function checkBadgeVisibility(builtBy: BuiltBy): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  if (
    typeof process !== "undefined" &&
    process.env?.NODE_ENV !== "development"
  ) {
    return;
  }

  const { pathname } = window.parent.location;
  const extractedProjectId = pathname.split("/customer/")[1]?.split("/")[0];

  if (extractedProjectId) {
    projectRef = extractedProjectId;
  }

  originRef = window.parent.origin;
  const isOutsideStudio = pathname.startsWith("/customer/");

  if (isOutsideStudio && builtBy === "craftapp-ai") {
    showBadge();
  }
 
}

function renderBadge(): void {
  if (badgeElement || typeof document === "undefined") return;

  const outer = document.createElement("div");
  outer.style.cssText = `
    position: fixed;
    bottom: 16px;
    right: 16px;
    z-index: 9999;
    opacity: 0;
    transform: translateY(8px);
    transition: opacity 0.3s ease, transform 0.3s ease;
    pointer-events: none;
  `;

  const inner = document.createElement("div");
  inner.style.cssText = `
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 4px;
    border-radius: 9999px;
    background: rgba(3, 7, 18, 0.9); /* gray-950/90 */
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border: 1px solid rgba(255, 255, 255, 0.1); /* white/10 */
    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5); /* shadow-2xl */
    pointer-events: auto;
  `;

  const link = document.createElement("div");
  link.style.cssText = `
    display: flex;
    cursor: pointer;
    align-items: center;
    gap: 6px;
    padding-left: 4px;
    padding-right: 4px;
  `;
  link.setAttribute("role", "button");
  link.addEventListener("click", () => {
    const url = `${originRef}/dashboard/project/${projectRef}?tab=Preview&target=ai`;
    window.open(url, "_blank");
  });

  const img = document.createElement("img");
  img.src = "craftapp_logo.svg";
  img.alt = "CraftApp Logo";
  img.width = 20;
  img.height = 20;
  img.style.cssText = "width:18px;height:18px;display:block";

  const text = document.createElement("span");
  text.style.cssText = `
    font-size: 10px;
    font-weight: 700;
    color: #e5e7eb; /* gray-200 */
    letter-spacing: -0.025em; /* tracking-tight */
    user-select: none;
    white-space: nowrap;
  `;
  text.textContent = "Built with CraftApp";

  const closeBtn = document.createElement("button");
  closeBtn.style.cssText = `
    display: flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    border-radius: 9999px;
    color: #6b7280; /* gray-500 */
    background: transparent;
    border: none;
    cursor: pointer;
    padding: 0;
    transition: color 0.2s ease, background-color 0.2s ease;
  `;
  closeBtn.setAttribute("title", "Close badge");
  closeBtn.innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"
    viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <path d="M18 6 6 18"/><path d="M6 6l12 12"/>
    </svg>
  `;

  closeBtn.addEventListener("mouseenter", () => {
    closeBtn.style.color = "#ffffff";
    closeBtn.style.backgroundColor = "rgba(255, 255, 255, 0.1)";
  });
  closeBtn.addEventListener("mouseleave", () => {
    closeBtn.style.color = "#6b7280";
    closeBtn.style.backgroundColor = "transparent";
  });

  closeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    hideBadge();
  });

  link.appendChild(img);
  link.appendChild(text);
  inner.appendChild(link);
  inner.appendChild(closeBtn);
  outer.appendChild(inner);

  document.body.appendChild(outer);
  badgeElement = outer;

  requestAnimationFrame(() => {
    outer.style.opacity = "1";
    outer.style.transform = "translateY(0)";
  });
}

function removeBadge(): void {
  if (badgeElement?.parentNode) {
    badgeElement.parentNode.removeChild(badgeElement);
    badgeElement = null;
  }
}
