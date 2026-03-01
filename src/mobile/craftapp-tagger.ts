let hoverOverlays: HTMLDivElement[] = [];
let hoverLabels: HTMLDivElement[] = [];
let selectionOverlays: HTMLDivElement[] = [];
let selectedTestId: string | null = null;
let hoveredTestId: string | null = null;

interface BlockedElement {
  element: HTMLElement;
  clickCaptureListener: (event: Event) => void;
  clickBubbleListener: (event: Event) => void;
  originalStyles: {
    pointerEvents: string;
    cursor: string;
  };
}
let blockedElements: BlockedElement[] = [];

function createOverlay(isTarget: boolean): HTMLDivElement {
  const div = document.createElement('div');
  div.setAttribute('data-editor-ui', 'true');
  const borderStyle = isTarget ? '3px dashed #1f7116' : '2px dashed #0f600680';
  div.style.cssText = `
    position: absolute;
    pointer-events: none;
    z-index: 9999;
    outline: ${borderStyle};
    background: transparent;
    border-radius: 4px;
    display: none;
    transition: opacity 0.1s ease;
  `;
  document.body.appendChild(div);
  return div;
}

function createLabel(): HTMLDivElement {
  const label = document.createElement('div');
  label.textContent = 'Dynamic Element';
  label.style.cssText = `
    position: absolute;
    z-index: 10000;
    background: #1f7116;
    color: white;
    font-size: 11px;
    padding: 2px 6px;
    border-radius: 3px;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.15s ease;
    white-space: nowrap;
  `;
  document.body.appendChild(label);
  return label;
}

function updateOverlay(overlay: HTMLDivElement, el: HTMLElement): void {
  const rect = el.getBoundingClientRect();
  overlay.style.display = 'block';
  overlay.style.top = `${rect.top + window.scrollY}px`;
  overlay.style.left = `${rect.left + window.scrollX}px`;
  overlay.style.width = `${rect.width}px`;
  overlay.style.height = `${rect.height}px`;
}

function updateLabel(label: HTMLDivElement, el: HTMLElement): void {
  const rect = el.getBoundingClientRect();
  label.style.display = 'block';
  label.style.top = `${rect.top + window.scrollY - 20}px`;
  label.style.left = `${rect.left + window.scrollX}px`;
  label.style.opacity = '1';
}

function cleanupOverlays(overlays: HTMLDivElement[]): void {
  overlays.forEach((overlay) => overlay.remove());
}



function handleMouseMove(e: MouseEvent): void {
  const el = e.target as HTMLElement | null;
  if (!el || el.closest('[data-editor-ui]') || el === document.body) {
    hoverOverlays.forEach((ov) => (ov.style.display = 'none'));
    hoverLabels.forEach((lbl) => (lbl.style.opacity = '0'));
    hoverOverlays = [];
    hoverLabels = [];
    hoveredTestId = null;
    return;
  }

  const testId = el.getAttribute('data-testid');
  if (!testId) {
    hoverOverlays.forEach((ov) => (ov.style.display = 'none'));
    hoverLabels.forEach((lbl) => (lbl.style.opacity = '0'));
    hoverOverlays = [];
    hoverLabels = [];
    hoveredTestId = null;
    return;
  }

  if (hoveredTestId === testId) return;

  cleanupOverlays(hoverOverlays);
  cleanupOverlays(hoverLabels);
  hoverOverlays = [];
  hoverLabels = [];

  const allMatching = Array.from(
    document.querySelectorAll<HTMLElement>(`[data-testid="${CSS.escape(testId)}"]`),
  );

  allMatching.forEach((matchEl) => {
    const isTarget = matchEl === el;
    const overlay = createOverlay(isTarget);
    updateOverlay(overlay, matchEl);
    hoverOverlays.push(overlay);
    if (isTarget && testId.includes('?dynamic=true')) {
      const label = createLabel();
      updateLabel(label, matchEl);
      hoverLabels.push(label);
    }
  });

  hoveredTestId = testId;
}




function handleMouseDown(e: MouseEvent): void {
  const el = e.target as HTMLElement | null;
  if (!el || el === document.body || el.closest('[data-editor-ui]')) return;

  const testId = el.getAttribute('data-testid');
  if (!testId) return;

  const allMatching = Array.from(
    document.querySelectorAll<HTMLElement>(`[data-testid="${CSS.escape(testId)}"]`),
  );

  allMatching.forEach((matchEl) => {
    const originalPointerEvents = matchEl.style.pointerEvents;
    const originalCursor = matchEl.style.cursor;

    matchEl.style.pointerEvents = 'auto';
    matchEl.style.cursor = 'default';
    matchEl.classList.add('edit-mode-disabled');

    const clickCaptureListener = (event: Event): void => {
      const selection = window.getSelection();
      if (selection && selection.toString().length > 0) return;
      if ((event.target as Element).closest?.('[data-editor-ui]')) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
    };

    const clickBubbleListener = (event: Event): void => {
      const selection = window.getSelection();
      if (selection && selection.toString().length > 0) return;
      if ((event.target as Element).closest?.('[data-editor-ui]')) return;
      event.preventDefault();
      event.stopPropagation();
    };

    matchEl.addEventListener('click', clickCaptureListener, true);
    matchEl.addEventListener('click', clickBubbleListener, false);

    blockedElements.push({
      element: matchEl,
      clickCaptureListener,
      clickBubbleListener,
      originalStyles: {
        pointerEvents: originalPointerEvents,
        cursor: originalCursor,
      },
    });
  });

  cleanupOverlays(selectionOverlays);
  selectionOverlays = [];

  allMatching.forEach((matchEl) => {
    const isTarget = matchEl === el;
    const overlay = createOverlay(isTarget);
    updateOverlay(overlay, matchEl);
    selectionOverlays.push(overlay);
  });

  selectedTestId = testId;

  const rect = allMatching[0].getBoundingClientRect();
  sendComputePosition(
    {
      top: rect.top,
      left: rect.left,
      right: rect.right,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height,
    },
    allMatching[0].outerHTML,
    testId,
  );
}

function sendComputePosition(
  position: {
    top: number;
    left: number;
    right: number;
    bottom: number;
    width: number;
    height: number;
  },
  element: string,
  source: string | null,
) {
  window.parent.postMessage(
    {
      type: 'COMPUTE_POSITION',
      payload: {
        position,
        element,
        source,
      },
    },
    '*',
  );
}

function cleanupBlockedElements(): void {
  blockedElements.forEach(
    ({ element, clickCaptureListener, clickBubbleListener, originalStyles }) => {
      element.removeEventListener('click', clickCaptureListener, true);
      element.removeEventListener('click', clickBubbleListener, false);
      element.style.pointerEvents = originalStyles.pointerEvents;
      element.style.cursor = originalStyles.cursor;
      element.classList.remove('edit-mode-disabled');
    },
  );
  blockedElements = [];
}

export function resetUI(): void {
  cleanupBlockedElements();
  selectedTestId = null;
  hoveredTestId = null;
  cleanupOverlays(hoverOverlays);
  cleanupOverlays(hoverLabels);
  cleanupOverlays(selectionOverlays);
  hoverOverlays = [];
  hoverLabels = [];
  selectionOverlays = [];
  document.querySelectorAll('.edit-mode-disabled').forEach((el) => {
    (el as HTMLElement).classList.remove('edit-mode-disabled');
  });
}

export default function enableTargeting(): void {
  if (hoverOverlays.length > 0 || selectionOverlays.length > 0) return;
  document.addEventListener('mousemove', handleMouseMove);
  document.addEventListener('mousedown', handleMouseDown, true);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') resetUI();
  });
}

export function disableTargeting(): void {
  document.removeEventListener('mousemove', handleMouseMove);
  document.removeEventListener('mousedown', handleMouseDown, true);
  resetUI();
}