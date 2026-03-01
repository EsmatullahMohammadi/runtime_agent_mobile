
import enableTargeting, { disableTargeting } from "./craftapp-tagger";


type SelectionState = {
  enabled: boolean;
  projectId: string;
};

type MessagePayload = {
  enable?: boolean;
  projectId?: string;
};

type CraftAppMessageEvent = MessageEvent<{
  type: string;
  payload?: MessagePayload;
}>;



const ACTIVE_PROJECT_KEY = "active_project_id";
const STORAGE_PREFIX = "__craftapp_mobile_";


let projectId: string | null = null;
let targetingEnabled: boolean = false;
let currentProjectId: string | null = null;
let messageListener: ((event: CraftAppMessageEvent) => void) | null = null;
let isInitialized: boolean = false;



function getStorageKey(id: string): string {
  return `${STORAGE_PREFIX}${id}`;
}

function detectProjectId(): void {
  const activeProjectId = sessionStorage.getItem(ACTIVE_PROJECT_KEY);

  if (activeProjectId) {
    currentProjectId = activeProjectId;
  } else {
    const match = window.location.pathname.match(/project\/([a-f0-9-]{36})/);
    currentProjectId = match?.[1] ?? null;
  }
}

function restoreSelectionState(): void {
  const id = currentProjectId;
  if (!id) return;

  const raw = sessionStorage.getItem(getStorageKey(id));
  if (!raw) return;

  try {
    const saved: SelectionState = JSON.parse(raw);
    if (saved.enabled && saved.projectId === id) {
      projectId = id;
    } else {
      sessionStorage.removeItem(getStorageKey(id));
    }
  } catch {
    sessionStorage.removeItem(getStorageKey(id));
  }
}

function setupMessageListener(): void {
  messageListener = (event: CraftAppMessageEvent) => {
    if (event.data?.type !== "ENABLE_SELECTION_MODE") return;

    const { enable, projectId: incomingProjectId } = event.data.payload || {};

    if (!incomingProjectId) return;

    sessionStorage.setItem(ACTIVE_PROJECT_KEY, incomingProjectId);

    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key?.startsWith(STORAGE_PREFIX)) {
        sessionStorage.removeItem(key);
      }
    }

    if (enable) {
      const state: SelectionState = {
        enabled: true,
        projectId: incomingProjectId,
      };
      sessionStorage.setItem(
        getStorageKey(incomingProjectId),
        JSON.stringify(state)
      );
      projectId = incomingProjectId;
    } else {
      sessionStorage.removeItem(getStorageKey(incomingProjectId));
      projectId = null;
    }

    syncTargeting();
  };

  window.addEventListener("message", messageListener);
}

function syncTargeting(): void {
  if (!projectId) {
    if (targetingEnabled) {
      disableTargeting();
      targetingEnabled = false;
    }
    return;
  }

  if (!targetingEnabled) {
    enableTargeting();
    targetingEnabled = true;
  }
}


export function init(): void {
  if (isInitialized) return;
  
  if (typeof window === "undefined" || typeof sessionStorage === "undefined") {
    return;
  }

  isInitialized = true;

  detectProjectId();
  restoreSelectionState();
  setupMessageListener();
  syncTargeting();
}

export function dispose(): void {
  if (!isInitialized) return;

  if (messageListener) {
    window.removeEventListener("message", messageListener);
    messageListener = null;
  }

  if (targetingEnabled) {
    disableTargeting();
    targetingEnabled = false;
  }

  isInitialized = false;
}


export function setProjectId(id: string | null): void {
  projectId = id;
  syncTargeting();
}


export function getProjectId(): string | null {
  return projectId;
}


export default init;