export interface ElementAttributes {
  id: string;
  afterId?: string | null;
  index?: number;
  parentId?: string;
  path?: string;
  type: string;
  mode?: string;
  isNew: boolean;
  textContent: string;
  children: ElementAttributes[];
  attributes?: Record<string, any>;
  dataset?: Record<string, any>;
}

export type Action = "delete" | "duplicate" | "bring-forward" | "send-backward";
export type ResizeDirection = "n" | "e" | "s" | "w" | "ne" | "nw" | "se" | "sw";

export interface BlockedElement {
  element: HTMLElement;
  clickCaptureListener: (event: Event) => void;
  clickBubbleListener: (event: Event) => void;
  originalStyles: {
    pointerEvents: string;
    cursor: string;
  };
}

export interface DragAndDropConfig {
  onElementSelected?: (id: string) => void;
  onTreeUpdate?: (tree: ElementAttributes[]) => void;
  onAIPromptSubmitted?: (data: {
    prompt: string;
    files: File[];
    id: string;
    path: string | null;
    element: HTMLElement;
  }) => void;
  theme?: "light" | "dark";
}

export interface DragAndDropAPI {
  init: () => void;
  destroy: () => void;
  updateElement: (element: HTMLElement) => void;
  selectElement: (element: HTMLElement) => void;
  deselectAll: () => void;
  undo: () => boolean;
  redo: () => boolean;
  setTheme: (theme: "light" | "dark") => void;
  // isProcessing: () => boolean;
}

export function createDragAndDrop(
  config: DragAndDropConfig = {},
): DragAndDropAPI {
  let activeElementRef: HTMLElement | null = null;
  let ghostElementRef: HTMLElement | null = null;
  let selectAbleElement: HTMLElement | null = null;
  let currentTargetContainerRef: HTMLElement | null = null;
  let activeElementPreviousContainer: HTMLElement | null = null;
  let activeElementsAttributes: ElementAttributes[] = [];
  const DRAG_THRESHOLD = 5;
  let controlsRef: HTMLElement | null = null;
  let controlsInitialized = false;
  let resizeWrapperRef: HTMLElement | null = null;
  let isResizingRef = false;
  let selectedElementRef: HTMLElement | null = null;
  let clickTimeoutRef: number | null = null;
  let horizontalGuideRef: HTMLDivElement | null = null;
  let verticalGuideRef: HTMLDivElement | null = null;
  let centerCrosshairRef: HTMLDivElement | null = null;
  let selectedElementsRef: HTMLElement[] = [];
  let selectedElementsBackRef: HTMLElement[] = [];
  let isMultiSelectKeyPressed = false;
  let isMultiSelectKeyPressedRef = false;
  let parentAppTheme = config.theme || "dark";
  let elementTrees: ElementAttributes[] = [];
  let historyStack: ElementAttributes[][] = [];
  let historyIndex = -1;
  let isRestoring = false;
  const MAX_HISTORY = 50;
  let controlPanelRef: HTMLElement | null = null;
  let resizeObserverRef: ResizeObserver | null = null;
  let blockedElementsRef: BlockedElement[] = [];
  let latestHandlersRef: {
    handleControlClick: (e: MouseEvent, action: Action) => void;
  } = {
    handleControlClick: () => {},
  };
  let currentHoveredElementRef: Element | null = null;
  let hoverLabelRef: HTMLSpanElement | null = null;
  const cleanupHandlers: Array<() => void> = [];
  let aiTextareaRef: HTMLTextAreaElement | null = null;

  const getDirectTextContent = (el: HTMLElement): string => {
    return Array.from(el.childNodes)
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => (node as Text).textContent || "")
      .join("")
      .trim();
  };

  const getElementAttributes = (
    el: HTMLElement,
    parentId: string | null,
    afterId: string | null,
  ): ElementAttributes => {
    const styleObject: Record<string, string> = {};
    const styleAttr = el.getAttribute("style");
    if (styleAttr) {
      styleAttr.split(";").forEach((declaration) => {
        const [property, value] = declaration.split(":").map((p) => p.trim());
        if (property && value) styleObject[property] = value;
      });
    }
    const bgImage = window.getComputedStyle(el).backgroundImage;
    if (bgImage && bgImage !== "none") {
      styleObject["background-image"] = bgImage;
    }
    const attributes: Record<string, any> = {};
    if (Object.keys(styleObject).length > 0) attributes.style = styleObject;
    Array.from(el.attributes).forEach((attr) => {
      if (attr.name !== "style") attributes[attr.name] = attr.value;
    });
    return {
      id: el.getAttribute("data-id") || "",
      afterId,
      index: 0,
      parentId: el.parentElement?.getAttribute("data-id") ?? undefined,
      path: el.getAttribute("data-path") || "",
      type: el.tagName.toLowerCase(),
      isNew: true,
      textContent: getDirectTextContent(el),
      children: [],
      attributes,
      dataset: { ...el.dataset },
    };
  };

  const fileToCustomDataURL = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== "string") {
          return reject(new Error("FileReader result is not a string"));
        }
        const base64Data = reader.result.split(",")[1];
        const mimeType = file.type || "application/octet-stream";
        const filename = file.name || "unknown";
        const customDataURL = `data:${mimeType};name=${encodeURIComponent(
          filename,
        )};base64,${base64Data}`;
        resolve(customDataURL);
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  };

  const dispatchUpdate = () => {
    if (typeof window === "undefined") return;
    window.parent?.document?.dispatchEvent(
      new CustomEvent("NEXTJS_TREE_UPDATE", {
        detail: { tree: elementTrees },
      }),
    );
    config.onTreeUpdate?.(elementTrees);
  };

  const clearTransientFlags = (
    nodes: ElementAttributes[],
  ): ElementAttributes[] => {
    return nodes.map(({ isNew, ...node }) => {
      if (node.children) node.children = clearTransientFlags(node.children);
      return node as ElementAttributes;
    });
  };

  const takeSnapshot = () => {
    if (isRestoring) return;
    const snapshot = clearTransientFlags(
      JSON.parse(JSON.stringify(elementTrees)),
    );
    const newHistory = historyStack.slice(0, historyIndex + 1);
    newHistory.push(snapshot);
    if (newHistory.length > MAX_HISTORY) newHistory.shift();
    historyStack = newHistory;
    historyIndex = newHistory.length - 1;
  };

  const applySnapshotToDOM = (
    snapshot: ElementAttributes[],
  ): ElementAttributes[] => {
    const reconcileStructure = (node: ElementAttributes) => {
      const el = document.querySelector(`[data-id=${node.id}]`);
      if (!el) return;
      let targetParent: HTMLElement | null = null;
      if (node.parentId) {
        targetParent = document.querySelector(
          `[data-id=${node.parentId}]`,
        ) as HTMLElement | null;
      }
      if (!targetParent) {
        targetParent = document.querySelector(
          "#editor-root",
        ) as HTMLElement | null;
      }
      if (!targetParent) {
        targetParent = document.body;
      }
      node.index = Array.from(targetParent.children).indexOf(el);
      if (node.children) {
        node.children.forEach(reconcileStructure);
      }
    };
    snapshot.forEach(reconcileStructure);

    const applyNode = (node: ElementAttributes) => {
      const elements = document.querySelectorAll(
        `[data-id="${node.id}"]`,
      ) as NodeListOf<HTMLElement>;
      if (!elements.length) return;
      const skipTextUpdate = elements.length > 1;
      elements.forEach((el) => {
        const isDeleted = node.dataset?.deletedElement === "true";
        if (isDeleted) {
          el.dataset.deletedElement = "true";
          el.style.display = "none";
        } else {
          delete el.dataset.deletedElement;
          el.style.removeProperty("display");
        }
        Object.keys(el.dataset).forEach((key) => {
          if (key !== "deletedElement") delete el.dataset[key];
        });
        if (node.dataset) {
          Object.entries(node.dataset).forEach(([key, val]) => {
            if (key !== "deletedElement") {
              el.dataset[key] = val;
            }
          });
        }
        el.removeAttribute("style");
        el.style.cssText = "";
        const styleObj = node.attributes?.style;
        if (styleObj && typeof styleObj === "object") {
          Object.entries(styleObj).forEach(([prop, val]) => {
            if (prop && val != null) {
              const camel = prop.replace(/-([a-z])/g, (_, c) =>
                c.toUpperCase(),
              );
              (el.style as any)[camel] = val;
            }
          });
        }
        if (node.attributes) {
          Object.entries(node.attributes).forEach(([name, val]) => {
            if (name === "style") return;
            if (val == null || val === "") {
              el.removeAttribute(name);
            } else {
              el.setAttribute(name, String(val));
            }
          });
        }
        if (!skipTextUpdate && node.textContent !== undefined) {
          let child = el.firstChild;
          while (child) {
            const next = child.nextSibling;
            if (child.nodeType === Node.TEXT_NODE) {
              el.removeChild(child);
            }
            child = next;
          }
          if (node.textContent !== "") {
            el.appendChild(document.createTextNode(node.textContent));
          }
        }
      });
      if (node.children) {
        node.children.forEach(applyNode);
      }
    };
    snapshot.forEach(applyNode);
    return JSON.parse(JSON.stringify(snapshot));
  };

  const undo = () => {
    if (historyIndex <= 0) return false;
    historyIndex--;
    const snapshot = historyStack[historyIndex];
    if (!snapshot) return false;
    isRestoring = true;
    elementTrees = applySnapshotToDOM(snapshot);
    setTimeout(() => (isRestoring = false), 0);
    dispatchUpdate();
    return true;
  };

  const redo = () => {
    if (historyIndex >= historyStack.length - 1) return false;
    historyIndex++;
    const snapshot = historyStack[historyIndex];
    if (!snapshot) return false;
    isRestoring = true;
    elementTrees = applySnapshotToDOM(snapshot);
    setTimeout(() => (isRestoring = false), 0);
    dispatchUpdate();
    return true;
  };

  const removeNodeById = (id: string): ElementAttributes | null => {
    const findAndRemove = (
      nodes: ElementAttributes[],
    ): ElementAttributes | null => {
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        if (node.id === id) {
          return nodes.splice(i, 1)[0];
        }
        if (node.children) {
          const removed = findAndRemove(node.children);
          if (removed) return removed;
        }
      }
      return null;
    };
    return findAndRemove(elementTrees);
  };

  const insertNode = (
    node: ElementAttributes,
    newParentId: string | null,
    insertAfterId: string | null,
  ) => {
    if (newParentId === null) {
      elementTrees.push(node);
      return;
    }
    const findParent = (
      nodes: ElementAttributes[],
    ): ElementAttributes | null => {
      for (const n of nodes) {
        if (n.id === newParentId) return n;
        if (n.children) {
          const found = findParent(n.children);
          if (found) return found;
        }
      }
      return null;
    };
    const parent = findParent(elementTrees);
    if (!parent) {
      elementTrees.push(node);
      return;
    }
    if (!parent.children) parent.children = [];
    if (insertAfterId === null) {
      parent.children.unshift(node);
    } else {
      const idx = parent.children.findIndex(
        (child) => child.id === insertAfterId,
      );
      if (idx === -1) {
        parent.children.push(node);
      } else {
        parent.children.splice(idx + 1, 0, node);
      }
    }
  };

  const moveElementInTree = (
    elementId: string,
    newParentId: string | null,
    insertAfterId: string | null = null,
  ) => {
    if (isRestoring) return;
    const node = removeNodeById(elementId);
    if (!node) return;
    node.parentId = newParentId || undefined;
    node.afterId = insertAfterId;
    insertNode(node, newParentId, insertAfterId);
    dispatchUpdate();
    takeSnapshot();
  };

  const traversing = (
    currentElement: HTMLElement,
    parentId: string | null,
  ): ElementAttributes | null => {
    if (!currentElement.hasAttribute("data-id")) return null;
    let afterId: string | null = null;
    let sibling = currentElement.previousElementSibling;
    while (sibling) {
      if (
        sibling instanceof HTMLElement &&
        sibling.hasAttribute("data-id") &&
        sibling.getAttribute("data-id") !== ""
      ) {
        afterId = sibling.getAttribute("data-id");
        break;
      }
      sibling = sibling.previousElementSibling;
    }
    const elementAttributes = getElementAttributes(
      currentElement,
      parentId,
      afterId,
    );
    Array.from(currentElement.children).forEach((child) => {
      if (child instanceof HTMLElement && child.id !== "main-resize-wrapper") {
        const childElement = traversing(child, elementAttributes.id);
        if (childElement) {
          elementAttributes.children.push(childElement);
        }
      }
    });
    return elementAttributes;
  };

  const updateElementAttributes = (element: HTMLElement) => {
    if (isRestoring) return;
    if (!element.parentElement) return;
    if (!element.hasAttribute("data-id")) return;

    const removeNodeByIdLocal = (id: string | null) => {
      const findAndRemove = (nodes: ElementAttributes[]): boolean => {
        for (let i = 0; i < nodes.length; i++) {
          if (nodes[i].id === id) {
            nodes.splice(i, 1);
            return true;
          }
          if (nodes[i].children && findAndRemove(nodes[i].children)) {
            return true;
          }
        }
        return false;
      };
      findAndRemove(elementTrees);
    };

    removeNodeByIdLocal(element.getAttribute("data-id"));
    const currentParentId =
      element.parentElement.getAttribute("data-id") || null;
    const newTree = traversing(element, currentParentId);
    if (newTree) {
      elementTrees.push(newTree);
    }
    const seen = new Set<string>();
    elementTrees = elementTrees.filter((t) => {
      if (!t || !t.id || seen.has(t.id)) return false;
      seen.add(t.id);
      return true;
    });
    dispatchUpdate();
    takeSnapshot();
    return elementTrees;
  };

  // ============================================================================
  // CONTROL PANEL
  // ============================================================================

  const createControlPanel = () => {
    let selectedFiles: File[] = [];
    let selectedFilesForPreview: File[] = [];
    const panel = document.createElement("div");
    panel.id = "element-panel";
    panel.className = "control-panel";
    if (parentAppTheme === "dark") {
      document.documentElement.classList.add("dark");
    }
    panel.style.display = "none";
    ["pointerdown", "mousedown", "click"].forEach((evt) =>
      panel.addEventListener(evt, (e) => e.stopPropagation()),
    );

    const deleteWrapper = document.createElement("div");
    deleteWrapper.className = "control-panel__delete-wrapper";
    deleteWrapper.id = "delete-wrapper";

    const deleteTooltip = document.createElement("div");
    deleteTooltip.textContent = "Delete element";
    deleteTooltip.className = "control-panel__delete-tooltip";

    const deleteButton = document.createElement("button");
    deleteButton.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18"
      viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path d="M10 11v6"/><path d="M14 11v6"/>
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>
      <path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
      </svg>
    `;
    deleteButton.className = "delete-btn";
    deleteButton.addEventListener(
      "mouseenter",
      () => (deleteTooltip.style.opacity = "1"),
    );
    deleteButton.addEventListener(
      "mouseleave",
      () => (deleteTooltip.style.opacity = "0"),
    );
    deleteButton.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      latestHandlersRef.handleControlClick(e, "delete");
    });
    deleteWrapper.appendChild(deleteButton);
    deleteWrapper.appendChild(deleteTooltip);

    const separator = document.createElement("div");
    separator.className = "control-panel__separator";
    separator.id = "delete-separator";

    const textareaWrapper = document.createElement("div");
    textareaWrapper.className = "control-panel__textarea-wrapper";

    const aiTextarea = document.createElement("textarea");
    aiTextareaRef = aiTextarea;
    aiTextarea.placeholder = "Type your AI prompt...";
    aiTextarea.rows = 1;
    aiTextarea.className = "control-panel__textarea hide-scrollbar";
    const autoResize = () => {
      aiTextarea.style.height = "auto";
      aiTextarea.style.height = `${aiTextarea.scrollHeight}px`;
    };
    aiTextarea.addEventListener("input", autoResize);

    const filesPreview = document.createElement("div");
    filesPreview.className =
      "control-panel__files-preview control-panel__files-preview--hidden";
    const renderFiles = () => {
      filesPreview.innerHTML = "";
      filesPreview.className = `control-panel__files-preview ${
        selectedFilesForPreview.length
          ? "control-panel__files-preview--visible"
          : "control-panel__files-preview--hidden"
      }`;
      selectedFilesForPreview.forEach((file, index) => {
        const row = document.createElement("div");
        row.className = "control-panel__file-row";
        const icon = document.createElement("span");
        icon.innerHTML = `
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"
          viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586"/>
          </svg>
        `;
        const name = document.createElement("span");
        name.textContent = file.name;
        name.className = "control-panel__file-name";
        const remove = document.createElement("button");
        remove.textContent = "✕";
        remove.className = "control-panel__file-remove";
        remove.addEventListener("click", () => {
          selectedFilesForPreview.splice(index, 1);
          renderFiles();
        });
        row.appendChild(icon);
        row.appendChild(name);
        row.appendChild(remove);
        filesPreview.appendChild(row);
      });
    };
    textareaWrapper.appendChild(aiTextarea);
    textareaWrapper.appendChild(filesPreview);

    const actionWrapper = document.createElement("div");
    actionWrapper.className = "control-panel__actions";

    const uploadButton = document.createElement("button");
    uploadButton.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-paperclip-icon lucide-paperclip"><path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"/></svg>
    `;
    uploadButton.className = "control-panel__upload-btn";

    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.multiple = true;
    fileInput.hidden = true;
    uploadButton.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      fileInput.click();
    });
    fileInput.addEventListener("change", async () => {
      if (!fileInput.files) return;
      for (const file of fileInput.files) {
        const customDataURL = await fileToCustomDataURL(file);
        selectedFiles.push({ data_url: customDataURL, file } as any);
      }
      selectedFilesForPreview.push(...Array.from(fileInput.files));
      renderFiles();
      fileInput.value = "";
    });

    const sendButton = document.createElement("button");
    sendButton.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14"
      viewBox="0 0 24 24" fill="none" stroke="white"
      stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="m22 2-7 20-4-9-9-4Z"/>
      <path d="M22 2 11 13"/>
      </svg>
    `;
    sendButton.className = "control-panel__send-btn";
    sendButton.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!selectedElementRef || !aiTextarea.value.trim()) return;
      window.parent.document.dispatchEvent(
        new CustomEvent("AI_PROMPT_SUBMITTED", {
          detail: {
            prompt: aiTextarea.value,
            files: selectedFiles,
            id: selectedElementRef.id,
            path: selectedElementRef.getAttribute("data-path"),
            element: selectedElementRef,
          },
        }),
      );
      config.onAIPromptSubmitted?.({
        prompt: aiTextarea.value,
        files: selectedFiles,
        id: selectedElementRef.id,
        path: selectedElementRef.getAttribute("data-path"),
        element: selectedElementRef,
      });
      aiTextarea.value = "";
      aiTextarea.style.height = "auto";
      selectedFiles = [];
      selectedFilesForPreview = [];
      renderFiles();
    });

    actionWrapper.appendChild(uploadButton);
    actionWrapper.appendChild(sendButton);
    actionWrapper.appendChild(fileInput);

    const leftRow = document.createElement("div");
    leftRow.className = "control-panel__left-row";
    leftRow.appendChild(deleteWrapper);
    leftRow.appendChild(separator);
    leftRow.appendChild(textareaWrapper);
    panel.appendChild(leftRow);
    panel.appendChild(actionWrapper);
    document.body.appendChild(panel);
    controlsRef = panel;
    return panel;
  };

  const GAP = 10;

  const showControls = (element: HTMLElement) => {
    if (!element) return;
    let panel = controlPanelRef;
    if (!panel) {
      panel = createControlPanel();
      if (!panel) return;
      panel.style.position = "absolute";
      panel.style.zIndex = "1001";
      panel.style.pointerEvents = "auto";
      document.body.appendChild(panel);
      controlPanelRef = panel;
    }
    panel.style.display = "flex";
    const rect = element.getBoundingClientRect();
    const panelRect = panel.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const space = {
      top: rect.top,
      bottom: viewportHeight - rect.bottom,
      left: rect.left,
      right: viewportWidth - rect.right,
    };
    let top = 0;
    let left = 0;
    if (space.top >= panelRect.height + GAP) {
      top = rect.top + window.scrollY - panelRect.height - GAP;
      left = rect.left + rect.width / 2 - panelRect.width / 2;
    } else if (space.bottom >= panelRect.height + GAP) {
      top = rect.bottom + window.scrollY + GAP;
      left = rect.left + rect.width / 2 - panelRect.width / 2;
    } else if (space.right >= panelRect.width + GAP) {
      top = rect.top + rect.height / 2 - panelRect.height / 2 + window.scrollY;
      left = rect.right + window.scrollX + GAP;
    } else if (space.left >= panelRect.width + GAP) {
      top = rect.top + rect.height / 2 - panelRect.height / 2 + window.scrollY;
      left = rect.left + window.scrollX - panelRect.width - GAP;
    } else {
      top = rect.bottom + window.scrollY + GAP;
      left = rect.left + window.scrollX;
    }
    left = Math.max(GAP, Math.min(left, viewportWidth - panelRect.width - GAP));
    top = Math.max(
      GAP,
      Math.min(
        top,
        document.documentElement.scrollHeight - panelRect.height - GAP,
      ),
    );
    panel.style.top = `${top}px`;
    panel.style.left = `${left}px`;
    if (aiTextareaRef) {
      setTimeout(() => {
        aiTextareaRef?.focus();
      }, 50);
    }
  };

  const hideControls = () => {
    if (controlPanelRef) {
      controlPanelRef.remove();
      controlPanelRef = null;
    }
    selectedElementRef = null;
  };

  const createResizeWrapper = (
    element: HTMLElement | SVGElement,
  ): (() => void) => {
    hideResizeHandles();
    const isSVG = element instanceof SVGElement;
    let container: HTMLElement | null = element.parentElement;
    while (container && getComputedStyle(container).position === "static") {
      container = container.parentElement;
    }
    if (!container) {
      container = document.body;
    }
    const overlay = document.createElement("div");
    overlay.className = "resize-handles-overlay";
    overlay.style.position = "absolute";
    overlay.style.pointerEvents = "none";
    overlay.style.zIndex = "1000";
    overlay.style.border = "1px solid green";
    overlay.style.boxSizing = "border-box";
    container.appendChild(overlay);
    resizeWrapperRef = overlay;
    selectedElementRef = element as HTMLElement;

    const getOffsetRelativeTo = (
      el: HTMLElement | SVGElement,
      parent: HTMLElement,
    ): { top: number; left: number } => {
      if (el instanceof SVGElement) {
        try {
          const rect = el.getBoundingClientRect();
          const parentRect = parent.getBoundingClientRect();
          return {
            top: rect.top - parentRect.top,
            left: rect.left - parentRect.left,
          };
        } catch (error) {
          console.warn("Error getting SVG position:", error);
          return { top: 0, left: 0 };
        }
      }
      const elPosition = getComputedStyle(el).position;
      if (elPosition === "fixed") {
        const rect = el.getBoundingClientRect();
        const parentRect = parent.getBoundingClientRect();
        return {
          top: rect.top - parentRect.top,
          left: rect.left - parentRect.left,
        };
      }
      let top = 0;
      let left = 0;
      let current: HTMLElement | null = el as HTMLElement;
      while (current && current !== parent) {
        top += current.offsetTop;
        left += current.offsetLeft;
        current = current.offsetParent as HTMLElement | null;
        if (!current) break;
      }
      if (parent !== document.body) {
        top -= parent.scrollTop;
        left -= parent.scrollLeft;
      }
      return { top, left };
    };

    const getElementDimensions = (el: HTMLElement | SVGElement) => {
      if (el instanceof SVGGraphicsElement) {
        try {
          const bbox = el.getBBox();
          return { width: bbox.width, height: bbox.height };
        } catch (error) {
          console.warn("Error getting SVG dimensions:", error);
        }
      }
      const computedStyle = getComputedStyle(el as HTMLElement);
      const rect = el.getBoundingClientRect();
      let width = parseFloat(computedStyle.width);
      let height = parseFloat(computedStyle.height);
      if (
        isNaN(width) ||
        computedStyle.position === "fixed" ||
        computedStyle.transform !== "none"
      ) {
        width = rect.width;
      }
      if (
        isNaN(height) ||
        computedStyle.position === "fixed" ||
        computedStyle.transform !== "none"
      ) {
        height = rect.height;
      }
      return { width, height };
    };

    const updateOverlay = () => {
      if (!element.isConnected || !overlay.parentElement) {
        hideResizeHandles();
        return;
      }
      const rect = element.getBoundingClientRect();
      const containerRect = container!.getBoundingClientRect();
      const dimensions = getElementDimensions(element);
      const offset = getOffsetRelativeTo(element, container!);
      overlay.style.left = `${offset.left}px`;
      overlay.style.top = `${offset.top}px`;
      overlay.style.width = `${dimensions.width}px`;
      overlay.style.height = `${dimensions.height}px`;
    };

    let animationFrame: number;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(animationFrame);
      animationFrame = requestAnimationFrame(updateOverlay);
    });
    observer.observe(element);
    if (isSVG && element.parentElement?.tagName === "svg") {
      observer.observe(element.parentElement);
    }
    resizeObserverRef = observer;
    updateOverlay();
    if (container !== document.body) {
      observer.observe(container);
    }

    const directions: ResizeDirection[] = [
      "n",
      "e",
      "s",
      "w",
      "ne",
      "nw",
      "se",
      "sw",
    ];
    directions.forEach((dir) => {
      const handle = document.createElement("div");
      handle.className = `resize-handle resize-handle-${dir}`;
      handle.style.pointerEvents = "auto";
      handle.style.position = "absolute";
      handle.style.width = "10px";
      handle.style.height = "10px";
      handle.style.backgroundColor = "green";
      handle.style.border = "1px solid white";
      handle.style.borderRadius = "50%";
      handle.style.zIndex = "1001";
      switch (dir) {
        case "n":
          handle.style.top = "-5px";
          handle.style.left = "50%";
          handle.style.transform = "translateX(-50%)";
          handle.style.cursor = "n-resize";
          break;
        case "s":
          handle.style.bottom = "-5px";
          handle.style.left = "50%";
          handle.style.transform = "translateX(-50%)";
          handle.style.cursor = "s-resize";
          break;
        case "e":
          handle.style.right = "-5px";
          handle.style.top = "50%";
          handle.style.transform = "translateY(-50%)";
          handle.style.cursor = "e-resize";
          break;
        case "w":
          handle.style.left = "-5px";
          handle.style.top = "50%";
          handle.style.transform = "translateY(-50%)";
          handle.style.cursor = "w-resize";
          break;
        case "ne":
          handle.style.top = "-5px";
          handle.style.right = "-5px";
          handle.style.cursor = "ne-resize";
          break;
        case "nw":
          handle.style.top = "-5px";
          handle.style.left = "-5px";
          handle.style.cursor = "nw-resize";
          break;
        case "se":
          handle.style.bottom = "-5px";
          handle.style.right = "-5px";
          handle.style.cursor = "se-resize";
          break;
        case "sw":
          handle.style.bottom = "-5px";
          handle.style.left = "-5px";
          handle.style.cursor = "sw-resize";
          break;
      }
      const startResize = (e: MouseEvent | TouchEvent) => {
        e.stopPropagation();
        e.preventDefault();
        initResize(e, dir);
      };
      handle.addEventListener("mousedown", startResize);
      handle.addEventListener("touchstart", startResize, { passive: false });
      overlay.appendChild(handle);
    });

    if (isSVG) {
      const mutationObserver = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (
            mutation.type === "attributes" &&
            (mutation.attributeName === "width" ||
              mutation.attributeName === "height" ||
              mutation.attributeName === "viewBox" ||
              mutation.attributeName === "transform")
          ) {
            updateOverlay();
          }
        });
      });
      mutationObserver.observe(element, {
        attributes: true,
        attributeFilter: ["width", "height", "viewBox", "transform"],
      });
      (element as any).__resizeMutationObserver = mutationObserver;
    }

    return () => {
      if (resizeObserverRef) {
        resizeObserverRef.disconnect();
      }
      if (isSVG && (element as any).__resizeMutationObserver) {
        (element as any).__resizeMutationObserver.disconnect();
        delete (element as any).__resizeMutationObserver;
      }
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
    };
  };

  const showResizeHandles = (element: HTMLElement) => {
    if (!element) return;
    createResizeWrapper(element);
  };

  const hideResizeHandles = () => {
    if (resizeWrapperRef) {
      resizeWrapperRef.remove();
      resizeWrapperRef = null;
    }
    if (resizeObserverRef) {
      resizeObserverRef.disconnect();
      resizeObserverRef = null;
    }
    selectedElementRef = null;
  };

  const initResize = (
    e: MouseEvent | TouchEvent,
    direction: ResizeDirection,
  ) => {
    const clientX =
      "touches" in e
        ? (e as TouchEvent).touches[0].clientX
        : (e as MouseEvent).clientX;
    const clientY =
      "touches" in e
        ? (e as TouchEvent).touches[0].clientY
        : (e as MouseEvent).clientY;
    e.preventDefault();
    e.stopPropagation();
    disableTextSelection();
    isResizingRef = true;
    const element = selectedElementRef;
    if (!element) return;
    const parent = element.parentElement;
    if (!parent) return;
    const elementStyle = getComputedStyle(element);
    const parentStyle = getComputedStyle(parent);
    const isInline = [
      "inline",
      "inline-block",
      "inline-flex",
      "inline-grid",
    ].includes(elementStyle.display);
    const originalStyles = {
      width: element.style.width,
      height: element.style.height,
      padding: element.style.padding,
      paddingLeft: element.style.paddingLeft,
      paddingRight: element.style.paddingRight,
      paddingTop: element.style.paddingTop,
      paddingBottom: element.style.paddingBottom,
      boxSizing: element.style.boxSizing,
      outline: element.style.outline,
      outlineOffset: element.style.outlineOffset,
    };
    const startWidth = parseFloat(elementStyle.width) || element.offsetWidth;
    const startHeight = parseFloat(elementStyle.height) || element.offsetHeight;
    const startPaddingLeft = parseFloat(elementStyle.paddingLeft) || 0;
    const startPaddingRight = parseFloat(elementStyle.paddingRight) || 0;
    const startPaddingTop = parseFloat(elementStyle.paddingTop) || 0;
    const startPaddingBottom = parseFloat(elementStyle.paddingBottom) || 0;
    element.style.boxSizing = "border-box";
    element.style.outline = "1px dashed #1f883d";
    element.style.outlineOffset = "2px";
    let animationFrameId: number | null = null;

    const handleMove = (moveEvent: MouseEvent | TouchEvent) => {
      const moveX =
        "touches" in moveEvent
          ? (moveEvent as TouchEvent).touches[0].clientX
          : (moveEvent as MouseEvent).clientX;
      const moveY =
        "touches" in moveEvent
          ? (moveEvent as TouchEvent).touches[0].clientY
          : (moveEvent as MouseEvent).clientY;
      hideControls();
      const deltaX = moveX - clientX;
      const deltaY = moveY - clientY;
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
      animationFrameId = requestAnimationFrame(() => {
        if (isInline) {
          let newPL = startPaddingLeft;
          let newPR = startPaddingRight;
          let newPT = startPaddingTop;
          let newPB = startPaddingBottom;
          switch (direction) {
            case "e":
              newPR = Math.max(startPaddingRight + deltaX, 4);
              break;
            case "w":
              newPL = Math.max(startPaddingLeft - deltaX, 4);
              break;
            case "s":
              newPB = Math.max(startPaddingBottom + deltaY, 4);
              break;
            case "n":
              newPT = Math.max(startPaddingTop - deltaY, 4);
              break;
            case "se":
              newPR = Math.max(startPaddingRight + deltaX, 4);
              newPB = Math.max(startPaddingBottom + deltaY, 4);
              break;
            case "sw":
              newPL = Math.max(startPaddingLeft - deltaX, 4);
              newPB = Math.max(startPaddingBottom + deltaY, 4);
              break;
            case "ne":
              newPR = Math.max(startPaddingRight + deltaX, 4);
              newPT = Math.max(startPaddingTop - deltaY, 4);
              break;
            case "nw":
              newPL = Math.max(startPaddingLeft - deltaX, 4);
              newPT = Math.max(startPaddingTop - deltaY, 4);
              break;
          }
          element.style.paddingLeft = `${newPL}px`;
          element.style.paddingRight = `${newPR}px`;
          element.style.paddingTop = `${newPT}px`;
          element.style.paddingBottom = `${newPB}px`;
        } else {
          let newWidth = startWidth;
          let newHeight = startHeight;
          switch (direction) {
            case "e":
              newWidth = Math.max(startWidth + deltaX, 20);
              break;
            case "w":
              newWidth = Math.max(startWidth - deltaX, 20);
              break;
            case "s":
              newHeight = Math.max(startHeight + deltaY, 20);
              break;
            case "n":
              newHeight = Math.max(startHeight - deltaY, 20);
              break;
            case "ne":
              newWidth = Math.max(startWidth + deltaX, 20);
              newHeight = Math.max(startHeight - deltaY, 20);
              break;
            case "nw":
              newWidth = Math.max(startWidth - deltaX, 20);
              newHeight = Math.max(startHeight - deltaY, 20);
              break;
            case "se":
              newWidth = Math.max(startWidth + deltaX, 20);
              newHeight = Math.max(startHeight + deltaY, 20);
              break;
            case "sw":
              newWidth = Math.max(startWidth - deltaX, 20);
              newHeight = Math.max(startHeight + deltaY, 20);
              break;
          }
          if (element.getAttribute("data-dynamic") === "true") {
            document
              .querySelectorAll(`[data-id=${element.getAttribute("data-id")}]`)
              .forEach((selectedElement: any) => {
                selectedElement.style.width = `${newWidth}px`;
                selectedElement.style.height = `${newHeight}px`;
              });
          } else {
            element.style.width = `${newWidth}px`;
            element.style.height = `${newHeight}px`;
          }
        }
        animationFrameId = null;
      });
    };

    const stopResize = () => {
      enableTextSelection();
      document.removeEventListener("mousemove", handleMove);
      document.removeEventListener("mouseup", stopResize);
      document.removeEventListener("touchmove", handleMove);
      document.removeEventListener("touchend", stopResize);
      isResizingRef = false;
      element.style.outline = originalStyles.outline || "";
      element.style.outlineOffset = originalStyles.outlineOffset || "";
      element.style.boxSizing = originalStyles.boxSizing || "";
      updateElementAttributes(element);
      showControls(element);
      showResizeHandles(element);
    };

    document.addEventListener("mousemove", handleMove);
    document.addEventListener("mouseup", stopResize);
    document.addEventListener("touchmove", handleMove, { passive: false });
    document.addEventListener("touchend", stopResize);
  };

  // ============================================================================
  // SELECTION & EDITING
  // ============================================================================

  const clearSelection = (selectedElement: HTMLElement) => {
    if (selectedElement.hasAttribute("data-dynamic")) {
      document
        .querySelectorAll(
          `[data-id=${selectedElement.getAttribute("data-id")}]`,
        )
        .forEach((element) => {
          element.classList.remove("selected-element");
          element.removeAttribute("data-selected");
        });
    } else {
      selectedElement.classList.remove("selected-element");
      selectedElement.removeAttribute("data-selected");
    }
    hideControls();
  };

  const handleControlClick = (e: MouseEvent, action: Action) => {
    e.stopPropagation();
    e.preventDefault();
    if (!selectedElementRef) return;
    switch (action) {
      case "delete": {
        const deletedElement = selectedElementRef;
        deletedElement.style.display = "none";
        deletedElement.dataset.deletedElement = "true";
        updateElementAttributes(deletedElement);
        hideControls();
        break;
      }
    }
  };

  const makeElementEditable = (element: HTMLElement | null) => {
    if (!element) return;
    if (element.dataset.__isEditing === "true") {
      const editableSpan = element.querySelector(
        '[data-editable="true"]',
      ) as HTMLElement | null;
      if (editableSpan) {
        editableSpan.focus({ preventScroll: true });
        const range = document.createRange();
        range.selectNodeContents(editableSpan);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
      return;
    }
    element.dataset.__isEditing = "true";
    const textNode = Array.from(element.childNodes).find(
      (n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim() !== "",
    ) as Text | undefined;
    const originalTextContent = textNode?.textContent || "";
    const editableSpan = document.createElement("span");
    editableSpan.textContent = originalTextContent;
    editableSpan.dataset.editable = "true";
    editableSpan.contentEditable = "true";
    editableSpan.style.cursor = "text";
    editableSpan.setAttribute("role", "textbox");
    editableSpan.setAttribute("aria-multiline", "true");
    if (textNode) {
      element.replaceChild(editableSpan, textNode);
    } else {
      element.appendChild(editableSpan);
    }
    let finalized = false;
    const finalizeEditing = () => {
      if (finalized) return;
      finalized = true;
      const newTextContent = editableSpan.textContent || "";
      const newTextNode = document.createTextNode(newTextContent);
      element.replaceChild(newTextNode, editableSpan);
      if (newTextContent !== originalTextContent) {
        updateElementAttributes(element);
      }
      if (selectedElementRef === element) {
        element.classList.add("selected-element");
      }
      cleanup();
    };
    const handleBlur = (e: FocusEvent) => {
      if (e.relatedTarget && element.contains(e.relatedTarget as Node)) {
        return;
      }
      finalizeEditing();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        editableSpan.blur();
      }
      if (e.key === "Escape") {
        e.preventDefault();
        editableSpan.textContent = originalTextContent;
        finalizeEditing();
      }
    };
    const cleanup = () => {
      editableSpan.removeEventListener("blur", handleBlur);
      editableSpan.removeEventListener("keydown", handleKeyDown);
      delete element.dataset.__isEditing;
      delete (element as any).__cleanupEditable;
    };
    editableSpan.addEventListener("blur", handleBlur);
    editableSpan.addEventListener("keydown", handleKeyDown);
    (element as any).__cleanupEditable = cleanup;
    setTimeout(() => {
      if (finalized) return;
      try {
        editableSpan.focus({ preventScroll: true });
        const range = document.createRange();
        range.selectNodeContents(editableSpan);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      } catch (err) {
        console.warn("Failed to focus or select text", err);
      }
    }, 10);
  };

  const handleElementDblClick = (event: MouseEvent) => {
    const target = event.target as HTMLElement;
    if (!target) return;
    if (
      target.classList.contains("resize-handle") ||
      target.classList.contains("panel-text-area") ||
      target.classList.contains("control-panel") ||
      target.classList.contains("panel-row") ||
      target?.parentElement?.classList.contains("panel-row") ||
      target?.parentElement?.classList.contains("send-button") ||
      target?.parentElement?.classList.contains("panel-textarea-wrapper") ||
      target.classList.contains("send-button")
    )
      return;
    hideResizeHandles();
    selectedElementRef = target;
    if (
      selectedElementRef.getAttribute("data-dynamic") === "true" ||
      selectedElementRef.getAttribute("data-lock") === "true"
    )
      return;
    target.classList.add("selected-element");
    makeElementEditable(target);
  };

  const handleElementClick = (event: MouseEvent) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;
    if (
      target.classList.contains("resize-handle") ||
      target.classList.contains("panel-text-area") ||
      target.classList.contains("panel-row") ||
      target?.parentElement?.classList.contains("panel-row") ||
      target?.parentElement?.classList.contains("send-button") ||
      target.classList.contains("control-panel") ||
      target?.parentElement?.classList.contains("panel-textarea-wrapper") ||
      target.classList.contains("send-button")
    )
      return;
    if (currentHoveredElementRef) {
      currentHoveredElementRef.classList.remove("hover-element");
      currentHoveredElementRef = null;
    }
    target.classList.remove("hover-element");
    removeLabel();
    target.setAttribute("data-selected", "true");
    selectAbleElement = target;
    selectedElementRef = target;
    clearSelection(target);
    showResizeHandles(target);
    showControls(target);
    config.onElementSelected?.(target.getAttribute("data-id") || "");
  };

  const handleMouseDown = (event: MouseEvent) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (
      target.classList.contains("resize-handle") ||
      target.classList.contains("panel-text-area") ||
      target.classList.contains("panel-row") ||
      target.classList.contains("send-button")
    )
      return;
    const selectableEl = target;
    const isInteractivePress = target.matches(
      "input, textarea, label, select, button, a, [contenteditable], svg",
    );
    if (isInteractivePress && !selectableEl) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    const originalPointerEvents = target.style.pointerEvents;
    const originalCursor = target.style.cursor;
    target.style.pointerEvents = "auto";
    target.style.cursor = "default";
    target.classList.add("edit-mode-disabled");
    const clickCaptureListener = (e: Event) => {
      const selection = window.getSelection();
      if (selection && selection.toString().length > 0) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    };
    const clickBubbleListener = (e: Event) => {
      const selection = window.getSelection();
      if (selection && selection.toString().length > 0) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
    };
    target.addEventListener("click", clickCaptureListener, true);
    target.addEventListener("click", clickBubbleListener, false);
    blockedElementsRef.push({
      element: target,
      clickCaptureListener,
      clickBubbleListener,
      originalStyles: {
        pointerEvents: originalPointerEvents,
        cursor: originalCursor,
      },
    });
    handleElementClick(event);
    try {
      updateElementAttributes(selectableEl);
      if (!selectableEl.parentElement) return;
      window.parent?.document?.dispatchEvent(
        new CustomEvent("ELEMENT_SELECTED", {
          detail: {
            id: selectableEl.getAttribute("data-id"),
          },
        }),
      );
    } catch (err) {
      console.warn("Could not dispatch ELEMENT_SELECTED to parent:", err);
    }
    const startX = event.clientX;
    const startY = event.clientY;
    if (selectableEl.getAttribute("data-dynamic") === "true") return;
    const onMoveDrag = (me: MouseEvent) => {
      const movedX = Math.abs(me.clientX - startX);
      const movedY = Math.abs(me.clientY - startY);
      if (movedX > DRAG_THRESHOLD || movedY > DRAG_THRESHOLD) {
        document.removeEventListener("mousemove", onMoveDrag);
        document.removeEventListener("mouseup", onUpDrag);
      }
    };
    const onUpDrag = () => {
      document.removeEventListener("mousemove", onMoveDrag);
      document.removeEventListener("mouseup", onUpDrag);
    };
    document.addEventListener("mousemove", onMoveDrag);
    document.addEventListener("mouseup", onUpDrag);
  };

  const cleanupBlockedElements = () => {
    blockedElementsRef.forEach(
      ({
        element,
        clickCaptureListener,
        clickBubbleListener,
        originalStyles,
      }) => {
        element.removeEventListener("click", clickCaptureListener, true);
        element.removeEventListener("click", clickBubbleListener, false);
        element.style.pointerEvents = originalStyles.pointerEvents;
        element.style.cursor = originalStyles.cursor;
        element.classList.remove("edit-mode-disabled");
        element.style.outline = "";
      },
    );
    blockedElementsRef = [];
  };

  // ============================================================================
  // STYLES & GUIDES
  // ============================================================================

  const injectStyles = () => {
    const style = document.createElement("style");
    style.textContent = `
      .resize-container { position: relative; }
      .resizable-element { position: absolute; top: 0; left: 0; box-sizing: border-box; }
      .resize-handles-wrapper { position: absolute; border: 1px solid green; pointer-events: none; box-sizing: border-box; }
      .resize-handle { position: absolute; width: 12px; height: 12px; background: #fff; border: 1px solid green; border-radius: 50%; z-index: 10; pointer-events: auto; }
      .resize-handle-n { top: -5px; left: 50%; transform: translateX(-50%); cursor: n-resize; }
      .resize-handle-e { top: 50%; right: -5px; transform: translateY(-50%); cursor: e-resize; }
      .resize-handle-s { bottom: -5px; left: 50%; transform: translateX(-50%); cursor: s-resize; }
      .resize-handle-w { top: 50%; left: -5px; transform: translateY(-50%); cursor: w-resize; }
      .resize-handle-ne { top: -5px; right: -5px; cursor: ne-resize; }
      .resize-handle-nw { top: -5px; left: -5px; cursor: nw-resize; }
      .resize-handle-se { bottom: -5px; right: -5px; cursor: se-resize; }
      .resize-handle-sw { bottom: -5px; left: -5px; cursor: sw-resize; }
      .scrollable-content { background-color: #16a34a !important; color: white !important; padding: 0.5rem 0.75rem !important; border-radius: 1rem !important; border-top-right-radius: 0 !important; max-width: 100% !important; max-height: 16rem !important; overflow: auto !important; word-break: break-word !important; white-space: pre-wrap !important; scrollbar-width: thin !important; scrollbar-color: rgba(255,255,255,0.5) transparent !important; }
      .scrollable-content::-webkit-scrollbar { width: 6px !important; height: 6px !important; }
      .scrollable-content::-webkit-scrollbar-track { background: transparent !important; }
      .scrollable-content::-webkit-scrollbar-thumb { background-color: rgba(255,255,255,0.5) !important; border-radius: 9999px !important; border: 2px solid transparent !important; }
      .scrollable-content .inner-content { background-color: #22c55e !important; padding: 0.5rem !important; border-radius: 0.75rem !important; overflow: auto !important; max-height: 14rem !important; }
      .delete-btn { width: 28px !important; height: 28px !important; margin-top: 8px !important; border-radius: 9999px !important; display: flex !important; align-items: center !important; justify-content: center !important; cursor: pointer !important; transition: background-color 150ms ease, color 150ms ease, transform 100ms ease !important; }
      .delete-btn:hover { background-color: #fee2e2 !important; color: #dc2626 !important; }
      .delete-btn:active { transform: scale(0.95) !important; }
      .upload-btn { cursor: pointer !important; transition: color 150ms ease !important; }
      .upload-btn:hover { color: #16a34a !important; }
      .guide-line { position: absolute; z-index: 9997; pointer-events: none; }
      .guide-line-horizontal { width: 100%; height: 1px; background: rgba(255, 50, 50, 0.7); left: 0; }
      .guide-line-vertical { width: 1px; height: 100%; background: rgba(255, 50, 50, 0.7); top: 0; }
      .center-crosshair { position: absolute; width: 15px; height: 15px; border-radius: 50%; border: 1px solid rgba(255, 50, 50, 0.7); z-index: 9997; pointer-events: none; }
      .center-crosshair::before, .center-crosshair::after { content: ''; position: absolute; background: rgba(255, 50, 50, 0.7); }
      .center-crosshair::before { width: 1px; height: 100vh; left: 50%; top: -50vh; }
      .center-crosshair::after { width: 100vw; height: 1px; top: 50%; left: -50vw; }
      .hover-element { outline: 2px dashed #22883D; outline-offset: 4px; border-radius: 2px; transition: outline 0.18s ease, outline-offset 0.18s ease; }
      .distance-span { position: absolute; z-index: 9998; pointer-events: none; }
      .distance-line { position: absolute; background: rgba(0, 150, 255, 0.7); }
      .distance-label { position: absolute; background: rgba(0, 100, 255, 0.8); color: white; padding: 2px 4px; border-radius: 3px; font-size: 12px; font-family: sans-serif; white-space: nowrap; transform: translate(-50%, -50%); }

      /* ===== Control Panel Base ===== */

       
        /* ===== Layout Fixes ===== */
        .control-panel__left-row {
            display: flex;
            flex: 1;
            align-items: flex-start;
            min-width: 0; /* Prevents flex item overflow */
        }
        .control-panel__textarea-wrapper {
            flex: 1;
            display: flex;
            flex-direction: column;
            padding: 0.5rem;
            gap: 0.25rem;
            min-width: 0; /* Ensures textarea shrinks correctly */
        }
        .control-panel__actions {
            display: flex;
            align-items: flex-end;
            gap: 0.25rem;
            padding: 0.5rem;
            align-self: flex-end;
            flex-shrink: 0; /* Prevents buttons from shrinking */
        }

        /* ===== Theme Support ===== */
        .control-panel {
            /* ... existing styles ... */
            background-color: white;
            color: #1e293b;
        }
        .dark .control-panel {
            background-color: #1f2937;
            color: white;
        }
        /* Ensure inputs/textareas inherit theme colors */
        .dark .control-panel__textarea {
            background-color: #374151;
            color: white;
        }
        .control-panel__textarea {
            background-color: #f9fafb;
            color: #1e293b;
        }
.control-panel {
  position: absolute;
  z-index: 999999;
  pointer-events: auto;
  display: flex;
  background-color: white;
  border-radius: 0.75rem;
  box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
  border: 1px solid #16a34a;
  width: 400px;
  max-width: 95%;
  padding: 0.25rem;
}

.dark .control-panel {
  background-color: #1f2937;
  color: white;
}

/* ===== Delete Wrapper ===== */
.control-panel__delete-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  width: 2.5rem;
  flex-shrink: 0;
  background-color: white;
  position: relative;
}

.dark .control-panel__delete-wrapper {
  background-color: #1f2937;
  color: white;
}

/* ===== Delete Tooltip ===== */
.control-panel__delete-tooltip {
  position: absolute;
  right: 100%;
  top: 0.5rem;
  margin-left: 0.5rem;
  padding: 0.25rem;
  font-size: 0.75rem;
  color: white;
  background-color: #16a34a;
  border-radius: 0.25rem;
  opacity: 0;
  pointer-events: none;
  white-space: nowrap;
  transition: opacity 150ms ease;
}

/* ===== Separator ===== */
.control-panel__separator {
  width: 1px;
  background-color: #d1d5db;
  height: 100%;
  margin: 0 0.25rem;
}

.dark .control-panel__separator {
  background-color: #4b5563;
}

/* ===== Textarea Wrapper ===== */
.control-panel__textarea-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 0.5rem;
  gap: 0.25rem;
}

/* ===== AI Textarea ===== */
.control-panel__textarea {
  width: 100%;
  resize: none;
  background-color: transparent;
  font-size: 0.875rem;
  color: #1e293b;
  line-height: 1.25rem;
  outline: none;
  max-height: 150px;
  overflow: auto;
}


.control-panel__textarea {
  background: transparent !important;   
}

.dark .control-panel__textarea {
  background: transparent !important;   
}

.dark .control-panel__textarea {
  color: white;
}

.control-panel__textarea.hide-scrollbar::-webkit-scrollbar {
  display: none;
}
.control-panel__textarea.hide-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

/* ===== Files Preview ===== */
.control-panel__files-preview {
  display: none;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 11px;
  color: #4b5563;
}

.dark .control-panel__files-preview {
  color: #d1d5db;
}

/* ===== File Row ===== */
.control-panel__file-row {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  background-color: #f3f4f6;
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
}

.dark .control-panel__file-row {
  background-color: #374151;
}

/* ===== File Name ===== */
.control-panel__file-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100px;
}

/* ===== File Remove Button ===== */
.control-panel__file-remove {
  color: #ef4444;
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
  font-size: inherit;
  line-height: 1;
}

.control-panel__file-remove:hover {
  color: #b91c1c;
}

/* ===== Action Wrapper ===== */
.control-panel__actions {
  display: flex;
  align-items: flex-end;
  gap: 0.25rem;
  padding: 0.5rem;
  align-self: flex-end;
}

/* ===== Upload Button ===== */
.control-panel__upload-btn {
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* ===== Send Button ===== */
.control-panel__send-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  background-color: #16a34a;
  border-radius: 9999px;
  color: white;
  cursor: pointer;
  pointer-events: auto;
  border: none;
  padding: 0;
  transition: background-color 150ms ease, transform 150ms ease;
}

.control-panel__send-btn:hover {
  background-color: #15803d;
}

.control-panel__send-btn:active {
  transform: scale(0.95);
}

/* ===== Utility: Hidden ===== */
.control-panel__files-preview--hidden {
  display: none;
}
.control-panel__files-preview--visible {
  display: flex;
}




    `;
    document.head.appendChild(style);
    cleanupHandlers.push(() => document.head.removeChild(style));

    if (!horizontalGuideRef) {
      const horizontalGuide = document.createElement("div");
      horizontalGuide.className = "guide-line guide-line-horizontal";
      horizontalGuide.style.display = "none";
      horizontalGuideRef = horizontalGuide;
      document.body.appendChild(horizontalGuide);
    }
    if (!verticalGuideRef) {
      const verticalGuide = document.createElement("div");
      verticalGuide.className = "guide-line guide-line-vertical";
      verticalGuide.style.display = "none";
      verticalGuideRef = verticalGuide;
      document.body.appendChild(verticalGuide);
    }
    if (!centerCrosshairRef) {
      const crosshair = document.createElement("div");
      crosshair.className = "center-crosshair";
      crosshair.style.display = "none";
      centerCrosshairRef = crosshair;
      document.body.appendChild(crosshair);
    }
  };

  const removeLabel = () => {
    if (hoverLabelRef) {
      hoverLabelRef.style.opacity = "0";
    }
  };

  const createLabel = (): HTMLSpanElement => {
    if (hoverLabelRef) return hoverLabelRef;
    const label = document.createElement("span");
    label.className = "hover-label-instance";
    label.style.cssText = `
      position: fixed;
      background: rgb(31,136,61);
      color: #fff;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 12px;
      pointer-events: none;
      z-index: 99999;
      transition: opacity 0.08s;
      opacity: 0;
    `;
    document.body.appendChild(label);
    hoverLabelRef = label;
    return label;
  };

  const positionLabel = (
    label: HTMLSpanElement,
    elementRect: DOMRect,
  ): void => {
    requestAnimationFrame(() => {
      const labelRect = label.getBoundingClientRect();
      const margin = 6;
      let top = elementRect.top - labelRect.height - margin;
      if (top < 4) top = elementRect.bottom + margin;
      let left = elementRect.left;
      const maxLeft = window.innerWidth - labelRect.width - 4;
      if (left > maxLeft) left = maxLeft;
      if (left < 4) left = 4;
      label.style.top = `${Math.round(top)}px`;
      label.style.left = `${Math.round(left)}px`;
      label.style.opacity = "1";
    });
  };

  const handleMouseOver = (event: MouseEvent): void => {
    const target = event.target as Element;
    if (
      target.nodeType !== Node.ELEMENT_NODE ||
      target.closest("#element-panel") ||
      target.closest(".resize-wrapper") ||
      target.closest(".resize-handle") ||
      target.matches("html, body") ||
      target.hasAttribute("data-selected")
    ) {
      removeLabel();
      return;
    }
    const prev = currentHoveredElementRef;
    if (prev) {
      if (prev.hasAttribute("data-dynamic") && prev.getAttribute("data-id")) {
        document
          .querySelectorAll(`[data-id="${prev.getAttribute("data-id")}"]`)
          .forEach((el) => {
            el.classList.remove("hover-element");
          });
      } else {
        prev.classList.remove("hover-element");
      }
    }
    currentHoveredElementRef = target;
    if (target.hasAttribute("data-dynamic") && target.getAttribute("data-id")) {
      document
        .querySelectorAll(`[data-id="${target.getAttribute("data-id")}"]`)
        .forEach((el) => {
          el.classList.add("hover-element");
        });
    } else {
      target.classList.add("hover-element");
    }
    const dynamicElement = target.closest('[data-dynamic="true"]');
    if (dynamicElement && !dynamicElement.hasAttribute("data-selected")) {
      const label = createLabel();
      label.textContent = "Dynamic Element (text content is not editable)";
      const rect = dynamicElement.getBoundingClientRect();
      positionLabel(label, rect);
    } else {
      removeLabel();
    }
  };

  const disableTextSelection = () => {
    if (typeof document === "undefined") return;
    document.body.classList.add("resizing-active");
    document.body.style.userSelect = "none";
    document.body.style.webkitUserSelect = "none";
  };

  const enableTextSelection = () => {
    if (typeof document === "undefined") return;
    document.body.classList.remove("resizing-active");
    document.body.style.userSelect = "";
    document.body.style.webkitUserSelect = "";
  };

  // ============================================================================
  // EVENT LISTENERS SETUP For Theme mamangement
  // ============================================================================

  const applyTheme = (theme: "light" | "dark") => {
    parentAppTheme = theme;
    if (typeof document !== "undefined") {
      if (theme === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    }

    if (aiTextareaRef) {
      setTimeout(() => {
        aiTextareaRef?.focus();
      }, 50);
    }
  };

  const setupEventListeners = () => {
    if (typeof document === "undefined") return;

    document.addEventListener("mousedown", handleMouseDown, { passive: false });
    document.addEventListener("dblclick", handleElementDblClick);
    document.addEventListener("mouseover", handleMouseOver);

    window.addEventListener("UPDATE_THEME", handleUpdateTheme as EventListener);
    document.addEventListener(
      "UPDATE_THEME",
      handleUpdateTheme as EventListener,
    );

    const handleClickOutside = (event: MouseEvent) => {
      if (
        controlsRef &&
        !controlsRef.contains(event.target as Node) &&
        selectedElementRef !== event.target
      ) {
        hideControls();
      }
    };
    document.addEventListener("click", handleClickOutside);

    const handleUndo = (event: CustomEvent) => {
      if ((event.detail as any).isUndo) undo();
    };
    const handleRedo = (event: CustomEvent) => {
      if ((event.detail as any).isRedo) redo();
    };
    document.addEventListener("GET_UNDO", handleUndo as EventListener);
    document.addEventListener("GET_REDO", handleRedo as EventListener);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Control" || e.key === "Meta") {
        isMultiSelectKeyPressed = true;
        isMultiSelectKeyPressedRef = true;
      }
      if (e.key === "Escape" && selectedElementsRef.length > 0) {
        e.preventDefault();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Control" || e.key === "Meta") {
        isMultiSelectKeyPressed = false;
        isMultiSelectKeyPressedRef = false;
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("keyup", handleKeyUp);

    const handleSelectedEvent = (event: CustomEvent) => {
      const { selectedDomIds } = (event.detail as any).payload;
      const previouslySelected = document.querySelectorAll(".selected-element");
      previouslySelected.forEach((element: any) => {
        selectedElementsRef.push(element);
      });
      if (selectedDomIds.length === 0) {
        selectedElementRef = null;
        return;
      }
      selectedDomIds.forEach((selectedId: string) => {
        const selectable = document.querySelector(
          `[data-id=${selectedId}]`,
        ) as HTMLElement;
        if (!selectable) return;
        selectable.classList.add("selected-element");
        if (!selectable.hasAttribute("tabindex")) {
          selectable.tabIndex = -1;
        }
        if (!selectable.parentElement) return;
        updateElementAttributes(selectable.parentElement);
      });
      const primaryElementId = selectedDomIds[selectedDomIds.length - 1];
      const primaryElement = document.querySelector(
        `[data-id=${primaryElementId}]`,
      ) as HTMLElement;
      if (primaryElement) {
        selectedElementRef = primaryElement;
        showControls(primaryElement);
        showResizeHandles(primaryElement);
        primaryElement.focus({ preventScroll: true });
      }
    };
    document.addEventListener(
      "SELECTED_EVENT",
      handleSelectedEvent as EventListener,
    );

    const handleElementUpdated = (event: CustomEvent) => {
      const payload = (event.detail as any).payload;
      if (payload && selectAbleElement) {
        updateElementAttributes(selectAbleElement);
        showResizeHandles(selectAbleElement);
      }
    };
    document.addEventListener(
      "ELEMENT_UPDATED",
      handleElementUpdated as EventListener,
    );

    const handleDispatchEmpty = (event: CustomEvent) => {
      const type = (event.detail as any).type;
      if (type === false && selectAbleElement) {
        updateElementAttributes(selectAbleElement);
      }
    };
    document.addEventListener(
      "DISPATCH_EMPTY_ELEMENTATTRIBUTE",
      handleDispatchEmpty as EventListener,
    );

    const handleUpdateResize = (event: CustomEvent) => {
      const elementId = (event.detail as any).elementId;
      if (elementId && selectAbleElement) {
        const element = document.querySelector(
          `[data-id=${elementId}]`,
        ) as HTMLElement;
        if (!element) return;
        showControls(element);
        showResizeHandles(element);
      }
    };
    document.addEventListener(
      "UPDATE_RESIZE_HANDLER",
      handleUpdateResize as EventListener,
    );

    const handleUpdateButtonStatus = (event: CustomEvent) => {
      const isDone = (event.detail as any).isDone;
      // isProcessing = isDone;
    };
    document.addEventListener(
      "UPDATE_BUTTON_STATUS",
      handleUpdateButtonStatus as EventListener,
    );

    cleanupHandlers.push(
      () =>
        window.removeEventListener(
          "UPDATE_THEME",
          handleUpdateTheme as EventListener,
        ),
      () => document.removeEventListener("mousedown", handleMouseDown),
      () => document.removeEventListener("dblclick", handleElementDblClick),
      () => document.removeEventListener("mouseover", handleMouseOver),
      () => document.removeEventListener("click", handleClickOutside),
      () =>
        document.removeEventListener("GET_UNDO", handleUndo as EventListener),
      () =>
        document.removeEventListener("GET_REDO", handleRedo as EventListener),
      () => document.removeEventListener("keydown", handleKeyDown),
      () => document.removeEventListener("keyup", handleKeyUp),
      () =>
        document.removeEventListener(
          "SELECTED_EVENT",
          handleSelectedEvent as EventListener,
        ),
      () =>
        document.removeEventListener(
          "ELEMENT_UPDATED",
          handleElementUpdated as EventListener,
        ),
      () =>
        document.removeEventListener(
          "DISPATCH_EMPTY_ELEMENTATTRIBUTE",
          handleDispatchEmpty as EventListener,
        ),
      () =>
        document.removeEventListener(
          "UPDATE_RESIZE_HANDLER",
          handleUpdateResize as EventListener,
        ),
      () =>
        document.removeEventListener(
          "UPDATE_BUTTON_STATUS",
          handleUpdateButtonStatus as EventListener,
        ),
      () =>
        document.removeEventListener(
          "UPDATE_THEME",
          handleUpdateTheme as EventListener,
        ),
    );
  };

  const handleUpdateTheme = (event: CustomEvent) => {
    const newTheme = (event.detail as any).theme as "light" | "dark";
    applyTheme(newTheme);
  };

  const init = () => {
    if (typeof document === "undefined") return;
    injectStyles();
    setupEventListeners();
    if (!controlsInitialized) {
      createControlPanel();
      controlsInitialized = true;
    }

    const theme =
      (localStorage.getItem("user-theme") as "light" | "dark") ||
      config.theme ||
      "dark";
    applyTheme(theme);
    latestHandlersRef = { handleControlClick };
  };

  const destroy = () => {
    cleanupHandlers.forEach((cleanup) => cleanup());
    cleanupHandlers.length = 0;
    cleanupBlockedElements();
    hideControls();
    hideResizeHandles();
    if (resizeObserverRef) {
      resizeObserverRef.disconnect();
      resizeObserverRef = null;
    }
    if (hoverLabelRef) {
      hoverLabelRef.remove();
      hoverLabelRef = null;
    }
  };

  const updateElement = (element: HTMLElement) => {
    updateElementAttributes(element);
  };

  const selectElement = (element: HTMLElement) => {
    selectedElementRef = element;
    showControls(element);
    showResizeHandles(element);
  };

  const deselectAll = () => {
    if (selectedElementRef) {
      clearSelection(selectedElementRef);
    }
  };

  const setTheme = (theme: "light" | "dark") => {
    applyTheme(theme);
  };

  const isProcessing = () => isProcessing;

  return {
    init,
    destroy,
    updateElement,
    selectElement,
    deselectAll,
    undo,
    redo,
    setTheme,
  };
}

let defaultInstance: DragAndDropAPI | null = null;

export function initDragAndDrop(config?: DragAndDropConfig): DragAndDropAPI {
  if (!defaultInstance) {
    defaultInstance = createDragAndDrop(config);
    defaultInstance.init();
  }
  return defaultInstance;
}

export function getDragAndDrop(): DragAndDropAPI | null {
  return defaultInstance;
}

export function destroyDragAndDrop(): void {
  if (defaultInstance) {
    defaultInstance.destroy();
    defaultInstance = null;
  }
}
