import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { outsideClick } from "../index.js";

describe("outsideClick action", () => {
  /** @type {HTMLDivElement} */
  let container;

  /** @type {HTMLDivElement} */
  let insideElement;

  /** @type {HTMLDivElement} */
  let outsideElement;

  /** @type {ReturnType<typeof outsideClick<HTMLDivElement>>} */
  let action;

  const handleOutclick = vi.fn();
  const mouseEvent = new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
  });

  /** Applies the action to the inside element and listens to its event. */
  function applyAction() {
    action = outsideClick(insideElement, { enabled: true });
    insideElement.addEventListener("outsideclick", handleOutclick);
  }

  /** @param {Event} originalEvent */
  const expectOutsideClick = (originalEvent) =>
    expect(handleOutclick).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ detail: { originalEvent } }),
    );

  beforeEach(() => {
    container = document.createElement("div");
    insideElement = document.createElement("div");
    outsideElement = document.createElement("div");

    container.appendChild(insideElement);
    container.appendChild(outsideElement);
    document.body.appendChild(container);
  });

  afterEach(() => {
    action.destroy();
    document.body.innerHTML = "";
    vi.clearAllMocks();
  });

  afterAll(() => {
    vi.restoreAllMocks();
  });

  it("should dispatch an `outsideclick` event containing the original `MouseEvent` when a click occurs outside", () => {
    applyAction();

    outsideElement.dispatchEvent(mouseEvent);

    expectOutsideClick(mouseEvent);
  });

  /**
   * At runtime, `PointerEvent` is a subclass of `MouseEvent`, so this test might seem
   * like it's just verifying basic JavaScript object assignment.
   * However, this acts as a critical regression guard: it ensures that future maintainers
   * do not accidentally break touch and stylus support by adding overly strict type
   * checks (e.g., `if (!(event instanceof MouseEvent))`) inside the action's logic.
   */
  it("should correctly pass a `PointerEvent` as the `originalEvent` in the payload", () => {
    applyAction();
    const pointerEvent = new PointerEvent("click", {
      bubbles: true,
      cancelable: true,
      pointerType: "touch",
    });

    outsideElement.dispatchEvent(pointerEvent);

    expectOutsideClick(pointerEvent);
  });

  it("should not dispatch an `outsideclick` event when a click occurs inside the element", () => {
    applyAction();

    insideElement.dispatchEvent(mouseEvent);

    expect(handleOutclick).not.toHaveBeenCalled();
  });

  it('should not dispatch an `outsideclick` event if the bound element is "falsy"', () => {
    // @ts-expect-error we are explicitely testing this edge case
    action = outsideClick(null, { enabled: true });

    expect(() => outsideElement.dispatchEvent(mouseEvent)).not.toThrow();
  });

  it("should not dispatch an `outsideclick` event if the event target is not a `Node`", () => {
    const event = new Event("click", {
      bubbles: true,
      cancelable: true,
    });
    applyAction();

    // We dispatch on window that is an `EventTarget` but not a `Node`
    window.dispatchEvent(event);

    expect(handleOutclick).not.toHaveBeenCalled();
  });

  it("should use the capture phase for both document listeners and remove them when destroyed", () => {
    const addEventListenerSpy = vi.spyOn(document, "addEventListener");
    const removeEventListenerSpy = vi.spyOn(document, "removeEventListener");
    applyAction();

    expect(addEventListenerSpy).toHaveBeenCalledTimes(2);
    expect(addEventListenerSpy).toHaveBeenNthCalledWith(
      1,
      "click",
      expect.any(Function),
      true,
    );
    expect(addEventListenerSpy).toHaveBeenNthCalledWith(
      2,
      "pointerdown",
      expect.any(Function),
      true,
    );

    // Trigger the cleanup mechanism explicitly
    action.destroy();

    expect(removeEventListenerSpy).toHaveBeenCalledTimes(2);
    expect(removeEventListenerSpy).toHaveBeenNthCalledWith(
      1,
      "click",
      expect.any(Function),
      true,
    );
    expect(removeEventListenerSpy).toHaveBeenNthCalledWith(
      2,
      "pointerdown",
      expect.any(Function),
      true,
    );

    outsideElement.dispatchEvent(mouseEvent);

    expect(handleOutclick).not.toHaveBeenCalled();

    addEventListenerSpy.mockRestore();
    removeEventListenerSpy.mockRestore();
  });

  it("should not dispatch an `outsideclick` event if the bound element is inside a Shadow DOM and is clicked", () => {
    // Recreating the failure scenario: the element bound
    // to the action lives inside the Shadow DOM.
    const host = document.createElement("div");
    const shadowRoot = host.attachShadow({ mode: "open" });

    // Insert the `insideElement` into the shadow tree and
    // append the host to the container.
    shadowRoot.appendChild(insideElement);
    container.appendChild(host);

    applyAction();

    // Click exactly on the element bound to the action and explicitly
    // setting composed: true to cross the Shadow DOM boundary.
    const shadowEvent = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      composed: true,
    });

    insideElement.dispatchEvent(shadowEvent);

    expect(handleOutclick).not.toHaveBeenCalled();
  });

  it("should not dispatch an `outsideclick` event if the element is detached during the event flow", () => {
    const transientChild = document.createElement("div");

    insideElement.appendChild(transientChild);
    // Register the aggressive listener before initializing the action.
    // In the capture phase, listeners run in registration order.
    // This ensures the node is removed before `outsideClick` evaluates it.
    const removeNodeFn = () => transientChild.remove();

    document.addEventListener("click", removeNodeFn, {
      capture: true,
      once: true,
    });

    // Initialize the action after the aggressive listener.
    applyAction();

    transientChild.dispatchEvent(mouseEvent);

    expect(document.contains(transientChild)).toBe(false);
    expect(handleOutclick).not.toHaveBeenCalled();
  });

  it("should not dispatch an `outsideclick` event if the element is moved to another branch of the DOM during the event flow", () => {
    const movingChild = document.createElement("div");

    insideElement.appendChild(movingChild);
    // Register a listener that physically moves the node
    // outside the container before our action runs.
    // This simulates a drag-and-drop start or a portal teleportation.
    const moveNodeFn = () => document.body.appendChild(movingChild);

    document.addEventListener("click", moveNodeFn, {
      capture: true,
      once: true,
    });

    // Initialize the action after the aggressive listener
    // to ensure it runs later in the capture phase
    applyAction();

    movingChild.dispatchEvent(mouseEvent);

    expect(movingChild.parentElement).toBe(document.body);
    expect(insideElement.contains(movingChild)).toBe(false);
    expect(handleOutclick).not.toHaveBeenCalled();

    movingChild.remove();
  });

  it("should attach and detach listeners based on the `enabled` option via the `update` lifecycle method", () => {
    const addEventListenerSpy = vi.spyOn(document, "addEventListener");
    const removeEventListenerSpy = vi.spyOn(document, "removeEventListener");

    // Initialize silently without attaching listeners
    action = outsideClick(insideElement, { enabled: false });

    expect(addEventListenerSpy).not.toHaveBeenCalled();

    // Enable the action, triggering the attachments
    action.update({ enabled: true });

    expect(addEventListenerSpy).toHaveBeenCalledTimes(2);

    // Disable the action, triggering the detachments
    action.update({ enabled: false });

    expect(removeEventListenerSpy).toHaveBeenCalledTimes(2);

    addEventListenerSpy.mockRestore();
    removeEventListenerSpy.mockRestore();
  });

  it("should prevent false positive outside clicks if the interaction started inside the element (drag-out protection)", () => {
    applyAction();

    // Simulate the user pressing the pointer inside the element
    insideElement.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, cancelable: true }),
    );

    // Simulate the user releasing the pointer outside the element
    outsideElement.dispatchEvent(mouseEvent);

    // The action must recognize this as a single continuous interaction
    // that originated inside, hence avoiding dispatch.
    expect(handleOutclick).not.toHaveBeenCalled();
  });

  it("should correctly dispatch an `outsideclick` event if both the start and end of the interaction occur outside", () => {
    applyAction();

    // Clean outside interaction
    outsideElement.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, cancelable: true }),
    );
    outsideElement.dispatchEvent(mouseEvent);

    expectOutsideClick(mouseEvent);
  });

  it("should reset the internal pointer state when detached to prevent stale state bugs upon re-enabling", () => {
    applyAction();

    // Simulate an interaction starting inside.
    // This sets the internal `isPointerDownInside` flag to `true`.
    insideElement.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, cancelable: true }),
    );

    // Disable the action before the interaction completes.
    // This calls `detach` and must purge the internal state.
    action.update({ enabled: false });

    // Re-enable the action at a later time.
    action.update({ enabled: true });

    // Fire an isolated click outside (e.g., a synthetic click or a new clean interaction).
    outsideElement.dispatchEvent(mouseEvent);

    // If the state was not reset during detach, the action would still believe
    // it's in the middle of a drag-out from the previous interaction and ignore this click.
    expectOutsideClick(mouseEvent);
  });
});
