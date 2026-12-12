(() => {
  function bind(surfaces, {enabled, origin, start, change, end}) {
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
        const point = origin?.(area, event) ?? {x: event.clientX, y: event.clientY};
        anchor = {id: event.pointerId, x: point.x, y: point.y};
        surface = area;
        area.setPointerCapture(event.pointerId);
        start?.(area);
        change(event.clientX-anchor.x, event.clientY-anchor.y);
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

  function stick(surfaces, pad, enabled, {horizontal = false, jump, tap} = {}) {
    const axis = {x: 0, y: 0, sprinting: false};
    const knob = pad.firstElementChild;
    const deadZone = 6;
    const rim = 34;
    let sceneGesture = false;
    let startedAt = 0;
    let farthest = 0;
    let canJump = false;
    function detectJump(dx, dy) {
      if (canJump && dy<-24 && -dy>Math.abs(dx)*1.5) {
        canJump = false;
        jump();
      }
    }
    const reset = bind(surfaces, {enabled, start(area) {
      sceneGesture = area!==pad;
      startedAt = performance.now();
      farthest = 0;
      canJump = Boolean(jump) && sceneGesture;
    }, end(dx, dy) {
      if(!enabled())return;
      detectJump(dx, dy);
      if(sceneGesture && Math.max(farthest,Math.hypot(dx,dy))<=8 && performance.now()-startedAt<=320){
        tap?.();
      }
    }, origin(area) {
      if (area !== pad) return;
      const bounds = pad.getBoundingClientRect();
      return {x: bounds.left+bounds.width/2, y: bounds.top+bounds.height/2};
    }, change(dx, dy) {
      farthest = Math.max(farthest,Math.hypot(dx,dy));
      detectJump(dx, dy);
      const y = horizontal ? 0 : dy;
      const length = Math.hypot(dx, y);
      const power = Math.max(0, Math.min(1, (length-deadZone)/(rim-deadZone)));
      axis.x = length ? power*dx/length : 0;
      axis.y = length ? -power*y/length : 0;
      axis.sprinting = length>=rim;
      knob.style.transform = `translate(${15*axis.x}px, ${-15*axis.y}px)`;
      pad.toggleAttribute('data-active', power>0);
      pad.toggleAttribute('data-sprinting', axis.sprinting);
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
