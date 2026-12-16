import contextCursor from "@/lib/contextCursor";

const DRAG_THRESHOLD_PX = 6; // pointer travel before a press becomes a drag, so clicks and selections stay intact
const SCROLL_SENSITIVITY = 1; // 1.0 moves the page exactly as far as the pointer
const INTERACTIVE_SELECTOR = "a, button, input, textarea, select, label, summary, [role='button'], [contenteditable]";

function enableDragToScroll(container: HTMLElement) {
	let pressed = false;
	let dragging = false;
	let startY = 0;
	let currentY = 0;
	let startScrollTop = 0;
	let frame = 0;

	const applyScroll = () => {
		frame = 0;
		container.scrollTop = startScrollTop - (currentY - startY) * SCROLL_SENSITIVITY;
	};

	const stop = () => {
		pressed = false;
		if (!dragging) return;
		dragging = false;
		container.style.scrollBehavior = "smooth";
		// Swallow the click that ends a drag so it does not trigger whatever is under the pointer.
		// The browser dispatches that click right after mouseup, before the timeout clears the guard.
		const swallowClick = (e: MouseEvent) => {
			e.stopPropagation();
			e.preventDefault();
		};
		window.addEventListener("click", swallowClick, { capture: true, once: true });
		setTimeout(() => window.removeEventListener("click", swallowClick, { capture: true }), 0);
	};

	container.addEventListener("mousedown", (e: MouseEvent) => {
		if (e.button !== 0) return;
		if ((e.target as Element).closest(INTERACTIVE_SELECTOR)) return;
		pressed = true;
		// clientY is viewport-relative: unlike pageY it does not shift while the page scrolls under the pointer.
		startY = currentY = e.clientY;
		startScrollTop = container.scrollTop;
	});

	container.addEventListener("mousemove", (e: MouseEvent) => {
		if (!pressed) return;
		currentY = e.clientY;
		if (!dragging) {
			if (Math.abs(currentY - startY) < DRAG_THRESHOLD_PX) return;
			dragging = true;
			// Re-anchor at the threshold so the page does not jump by the dead-zone distance.
			startY = currentY;
			// Smooth scrolling would animate every update and make the page trail behind the pointer.
			container.style.scrollBehavior = "auto";
			window.getSelection()?.removeAllRanges();
		}
		e.preventDefault();
		if (!frame) frame = requestAnimationFrame(applyScroll);
	});

	window.addEventListener("mouseup", stop);
	window.addEventListener("blur", stop);
}

const mq = window.matchMedia("(min-width: 640px)");
if (mq.matches) {
	contextCursor({
		radius: 25,
	});

	const container = document.documentElement;
	container.style.scrollBehavior = "smooth";
	enableDragToScroll(container);

	container.style.cursor = "none";
}
