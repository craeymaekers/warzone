/** Mouse, keyboard and touch, all funnelled into the game's `ctl` object. */
export class Input {
  constructor(canvas, api) {
    this.keys = new Set();
    this.mouse = { x: innerWidth / 2, y: innerHeight / 2 };
    this.mouseAim = true;
    this.mouseFire = false;
    this.touch = {};
    this.jumpEdge = false;
    this.pan = null;
    const human = () => { const g = api.game(); return g && !g.o.attract && !api.blocked() && g.team && !g.team.ai ? g : null; };

    addEventListener('keydown', (e) => {
      if (e.target.matches?.('input,select,textarea')) return;
      if (api.key(e)) { e.preventDefault(); return; }
      const g = api.game();
      if (!g || g.o.attract || api.blocked()) return;
      if (/^(Arrow|Space|Tab|Enter)/.test(e.code)) e.preventDefault();
      if (e.repeat) return;
      const h = human();
      if (h && h.phase === 'ready' && !/^(Meta|Control|Alt|Shift|Tab)/.test(e.code)) { h.beginPlay(); }
      this.keys.add(e.code);
      if (['Space', 'KeyW'].includes(e.code)) this.jumpEdge = true;
      if (/^Arrow(Up|Down)$/.test(e.code)) this.mouseAim = false;
      if (h) {
        if (/^Digit[1-5]$/.test(e.code)) api.fuse(+e.code[5]);
        if (e.code === 'KeyT') h.emote();
      }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.mouseFire = false; this.touch = {}; this.pan = null; });

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => {
      this.mouse = { x: e.clientX, y: e.clientY };
      this.mouseAim = true;
      if (api.skipMeme()) return;
      if (e.button === 1 || e.button === 2) { this.pan = { x: e.clientX, y: e.clientY, moved: 0, right: e.button === 2 }; canvas.setPointerCapture?.(e.pointerId); return; }
      const g = human();
      if (!g) return;
      api.closeDrawer();
      if (g.phase === 'ready') { g.beginPlay(); return; }
      if (e.pointerType !== 'touch') this.mouseFire = true;
    });
    addEventListener('pointermove', (e) => {
      if (this.pan) { const cam = api.camera(); const dx = e.clientX - this.pan.x; const dy = e.clientY - this.pan.y; cam.panX -= dx / cam.z; cam.panY -= dy / cam.z; this.pan.x = e.clientX; this.pan.y = e.clientY; this.pan.moved += Math.abs(dx) + Math.abs(dy); return; }
      if (e.pointerType === 'touch' && e.target !== canvas) return;
      if (Math.abs(e.clientX - this.mouse.x) + Math.abs(e.clientY - this.mouse.y) > 1) this.mouseAim = true;
      this.mouse = { x: e.clientX, y: e.clientY };
    });
    addEventListener('pointerup', (e) => { if (this.pan) { if (this.pan.right && this.pan.moved < 6 && human()) api.toggleDrawer(); this.pan = null; return; } if (e.pointerType !== 'touch') this.mouseFire = false; });
    addEventListener('pointercancel', () => { this.mouseFire = false; this.pan = null; });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); const cam = api.camera(); cam.user = Math.min(2.1, Math.max(0.42, cam.user * Math.exp(-e.deltaY * 0.0012))); }, { passive: false });

    for (const el of document.querySelectorAll('[data-hold]')) {
      const k = el.dataset.hold;
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); const g = human(); if (g?.phase === 'ready') { g.beginPlay(); return; } this.touch[k] = true; if (k === 'jump') this.jumpEdge = true; });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, () => { this.touch[k] = false; });
    }
  }

  /** Called before each simulation step for a human turn. */
  apply(ctl, world, needsPoint) {
    const k = this.keys; const t = this.touch;
    const left = k.has('KeyA') || k.has('ArrowLeft') || t.left; const right = k.has('KeyD') || k.has('ArrowRight') || t.right;
    ctl.move = (right ? 1 : 0) - (left ? 1 : 0);
    if (this.jumpEdge) { ctl.jump = true; this.jumpEdge = false; }
    ctl.jumpHeld = k.has('Space') || k.has('KeyW') || !!t.jump;
    ctl.fire = this.mouseFire || k.has('KeyF') || k.has('Enter') || !!t.fire;
    ctl.aimD = (k.has('ArrowUp') ? 1 : 0) - (k.has('ArrowDown') ? 1 : 0);
    ctl.aimTo = this.mouseAim || needsPoint ? world : null;
  }
  reset() { this.mouseFire = false; this.jumpEdge = false; }
}
