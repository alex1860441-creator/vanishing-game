(() => {
  function bind(surfaces, {enabled, start, change, end}) {
    let anchor = null;
    let surface = null;
    function reset() {
      if (!anchor) return;
      const id = anchor.id;
      anchor = null;
      if (surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
      surface = null;
      change(0, 0);
    }
    for (const area of surfaces) {
      area.addEventListener('pointerdown', event => {
        if (anchor || event.button !== 0 || !enabled()) return;
        event.preventDefault();
        anchor = {id: event.pointerId, x: event.clientX, y: event.clientY};
        surface = area;
        area.setPointerCapture(event.pointerId);
        start?.();
      });
      area.addEventListener('pointermove', event => {
        if (event.pointerId === anchor?.id) change(event.clientX-anchor.x, event.clientY-anchor.y);
      });
      area.addEventListener('pointerup', event => {
        if (event.pointerId !== anchor?.id) return;
        const {x, y} = anchor;
        reset();
        end?.(event.clientX-x, event.clientY-y);
      });
      for (const type of ['pointercancel', 'lostpointercapture']) {
        area.addEventListener(type, event => { if (event.pointerId === anchor?.id) reset(); });
      }
    }
    for (const type of ['blur', 'resize']) addEventListener(type, reset);
    document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
    return reset;
  }

  function stick(surfaces, pad, enabled, horizontal = false) {
    const axis = {x: 0, y: 0};
    const knob = pad.firstElementChild;
    const reset = bind(surfaces, {enabled, change(dx, dy) {
      const y = horizontal ? 0 : dy;
      const length = Math.hypot(dx, y);
      const power = Math.max(0, Math.min(1, (length-8)/34));
      axis.x = length ? power*dx/length : 0;
      axis.y = length ? -power*y/length : 0;
      knob.style.transform = `translate(${15*axis.x}px, ${-15*axis.y}px)`;
      pad.toggleAttribute('data-active', power>0);
    }});
    return {axis, reset};
  }

  function swipe(area, enabled, command) {
    let fired = false;
    function dispatch(dx, dy) {
      if (fired || Math.max(Math.abs(dx), Math.abs(dy))<26) return;
      fired = true;
      if (Math.abs(dx)>Math.abs(dy)) command(dx<0?'left':'right');
      else if (dy<0) command('jump');
    }
    return bind([area], {enabled, start: () => { fired = false; }, change: dispatch, end: dispatch});
  }

  window.VanishingGesture = {stick, swipe};
})();
