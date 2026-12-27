import { TAU, INK, ink, ell, poly, rrect, limb } from './util.js';

/* Solid props. Each draws upward from (0,0) = the middle of its base; r is a seeded rng. */

const shine = (c, x, y, w, h, a = 0.35) => { rrect(c, x, y, w, h, Math.min(w, h) / 2); c.fillStyle = `rgba(255,255,255,${a})`; c.fill(); };
const clipFill = (c, path, fill, details, lw = 4) => { path(); ink(c, fill, lw); c.save(); path(); c.clip(); details(); c.restore(); path(); ink(c, null, lw); };

export const PROPS = {
  // ---------------- garden
  pot(c, r) {
    const h = r.range(90, 130);
    clipFill(c, () => poly(c, [-44, 0, -60, -h + 20, 60, -h + 20, 44, 0]), '#d2703f', () => { c.fillStyle = 'rgba(90,20,30,.22)'; c.fillRect(20, -h, 60, h); shine(c, -44, -h + 30, 9, h - 50); });
    rrect(c, -70, -h, 140, 30, 5); ink(c, '#e4824d', 4); shine(c, -62, -h + 6, 60, 6);
    ell(c, 0, -h, 60, 9, 0, Math.PI, TAU); ink(c, '#5b3524', 4);
  },
  toadstool(c, r) {
    const h = r.range(80, 140); const w = r.range(60, 88); const red = r() < 0.6;
    c.beginPath(); c.moveTo(-18, 0); c.quadraticCurveTo(-10, -h * 0.5, -14, -h); c.lineTo(14, -h); c.quadraticCurveTo(11, -h * 0.5, 22, 0); c.closePath(); ink(c, '#f3e6cf', 4);
    c.beginPath(); c.ellipse(0, -h + 4, 32, 9, 0, 0, TAU); ink(c, '#dcc7a4', 3);
    clipFill(c, () => { c.beginPath(); c.moveTo(-w, -h); c.bezierCurveTo(-w, -h - w * 1.15, w, -h - w * 1.15, w, -h); c.quadraticCurveTo(0, -h + 18, -w, -h); }, red ? '#e23f35' : '#8a5fc9', () => {
      c.fillStyle = '#fff3dc'; for (let i = 0; i < 7; i++) { ell(c, r.range(-w, w), -h - r.range(4, w * 0.75), r.range(5, 12), r.range(4, 9)); c.fill(); }
      c.fillStyle = 'rgba(60,10,40,.2)'; c.fillRect(w * 0.35, -h - w, w, w * 2);
    });
  },
  gnome(c) {
    rrect(c, -40, -28, 34, 28, 9); ink(c, '#4a3a4a', 4); rrect(c, 6, -28, 34, 28, 9); ink(c, '#4a3a4a', 4);
    c.beginPath(); c.moveTo(-46, -24); c.quadraticCurveTo(-52, -105, 0, -110); c.quadraticCurveTo(52, -105, 46, -24); c.closePath(); ink(c, '#2f7fd0', 4);
    c.fillStyle = INK; c.fillRect(-47, -52, 94, 11); rrect(c, -10, -55, 20, 17, 3); ink(c, '#f7c52b', 3);
    ell(c, 0, -122, 30, 26); ink(c, '#f5b995', 4);
    c.beginPath(); c.moveTo(-34, -122); c.quadraticCurveTo(-30, -66, 0, -60); c.quadraticCurveTo(30, -66, 34, -122); c.quadraticCurveTo(16, -108, 0, -112); c.quadraticCurveTo(-16, -108, -34, -122); ink(c, '#fff', 4);
    c.beginPath(); c.moveTo(-40, -132); c.quadraticCurveTo(-12, -165, 10, -222); c.quadraticCurveTo(24, -165, 40, -132); c.quadraticCurveTo(0, -146, -40, -132); ink(c, '#e23f35', 4);
    ell(c, 0, -118, 9, 7); ink(c, '#ee9a77', 3); for (const x of [-12, 12]) { ell(c, x, -127, 3, 4); c.fillStyle = INK; c.fill(); }
  },
  can(c) { // watering can
    limb(c, (g) => { g.moveTo(48, -30); g.lineTo(112, -106); }, 14, '#5bb0a8', 4);
    poly(c, [100, -122, 134, -98, 120, -88, 94, -110]); ink(c, '#82cdc4', 4);
    c.beginPath(); c.arc(-44, -58, 36, 0.6 * Math.PI, 1.6 * Math.PI); c.lineWidth = 17; c.strokeStyle = INK; c.stroke(); c.lineWidth = 9; c.strokeStyle = '#5bb0a8'; c.stroke();
    clipFill(c, () => poly(c, [-54, 0, -48, -98, 48, -98, 54, 0]), '#5bb0a8', () => { shine(c, -36, -90, 11, 78); c.fillStyle = 'rgba(20,40,70,.18)'; c.fillRect(20, -100, 60, 100); c.fillStyle = '#82cdc4'; c.fillRect(-60, -30, 120, 9); });
    ell(c, 0, -98, 48, 9); ink(c, '#2f6d70', 4);
  },
  rock(c, r) {
    const w = r.range(45, 85); const h = w * r.range(0.8, 1.1);
    clipFill(c, () => poly(c, [-w, 0, -w * 0.9, -h * 0.5, -w * 0.4, -h, w * 0.3, -h * 0.95, w * 0.85, -h * 0.55, w, 0]), '#98a0b3', () => { poly(c, [-w, 0, -w * 0.2, -h * 0.4, w * 0.3, -h, w * 2, -h, w * 2, 0]); c.fillStyle = 'rgba(40,30,80,.22)'; c.fill(); shine(c, -w * 0.5, -h * 0.84, w * 0.5, 7); });
  },

  // ---------------- cellar
  crate(c, r) {
    const s = r.range(74, 104);
    rrect(c, -s / 2, -s, s, s, 3); ink(c, '#c08a4a', 4);
    c.lineWidth = 3; c.strokeStyle = 'rgba(60,25,30,.55)'; c.beginPath(); for (let i = 1; i < 4; i++) { c.moveTo(-s / 2, -s + (i * s) / 4); c.lineTo(s / 2, -s + (i * s) / 4); } c.stroke();
    for (const [x, y, w, h] of [[-s / 2, -s, 13, s], [s / 2 - 13, -s, 13, s], [-s / 2, -s, s, 13], [-s / 2, -13, s, 13]]) { rrect(c, x, y, w, h, 1); ink(c, '#dba862', 3); }
    c.save(); c.translate(0, -s / 2); c.rotate(-0.1); c.fillStyle = 'rgba(60,20,30,.75)'; c.font = `${s * 0.17}px "Bowlby One",Impact,sans-serif`; c.textAlign = 'center'; c.fillText(r.pick(['THIS WAY UP', 'FRAGILE', 'NOT BUGS', 'MISC.']), 0, 5, s - 34); c.restore();
  },
  jar(c, r) {
    const col = r.pick(['#d94f6b', '#f0a02e', '#7fb23c', '#8659b8']); const h = r.range(74, 100);
    clipFill(c, () => rrect(c, -32, -h, 64, h, 12), 'rgb(203,230,232)', () => { c.fillStyle = col; c.fillRect(-40, -h * 0.76, 80, h); c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 6; i++) { ell(c, r.range(-26, 26), -r.range(8, h * 0.7), r.range(4, 9)); c.fill(); } shine(c, -25, -h + 10, 8, h - 22, 0.6); });
    rrect(c, -30, -h - 14, 60, 18, 4); ink(c, '#e8d9b0', 4);
    c.save(); c.translate(0, -h * 0.42); rrect(c, -23, -13, 46, 26, 2); ink(c, '#fff5dc', 2.5); c.fillStyle = INK; c.font = '700 14px "Barlow Condensed",sans-serif'; c.textAlign = 'center'; c.fillText(r.pick(['JAM 1987', 'PICKLES?', 'DO NOT', 'CHUTNEY', 'TEETH']), 0, 5, 42); c.restore();
  },
  bottle(c, r) {
    const col = r.pick(['#3f7d4e', '#7c3347', '#3a6a8f']);
    clipFill(c, () => { c.beginPath(); c.moveTo(-24, 0); c.lineTo(-24, -82); c.quadraticCurveTo(-23, -104, -9, -114); c.lineTo(-9, -152); c.lineTo(9, -152); c.lineTo(9, -114); c.quadraticCurveTo(23, -104, 24, -82); c.lineTo(24, 0); c.closePath(); }, col, () => { shine(c, -17, -96, 7, 86, 0.4); c.fillStyle = 'rgba(20,5,40,.25)'; c.fillRect(8, -160, 20, 170); });
    rrect(c, -10, -166, 20, 18, 3); ink(c, '#c98a4b', 3.5); rrect(c, -24, -64, 48, 34, 1); ink(c, '#f4e4b8', 3);
    c.fillStyle = '#a02020'; c.font = '14px "Bowlby One",Impact,sans-serif'; c.textAlign = 'center'; c.fillText(r.pick(['XXX', '1902', 'GRAPE']), 0, -42, 42);
  },
  paint(c, r) {
    const col = r.pick(['#ff7a45', '#3fa7d6', '#f7c52b', '#ff5fa2']);
    clipFill(c, () => rrect(c, -42, -78, 84, 78, 4), '#b9c2cd', () => { c.fillStyle = 'rgba(40,40,80,.2)'; c.fillRect(14, -80, 40, 90); shine(c, -34, -70, 8, 60, 0.6); });
    rrect(c, -47, -84, 94, 12, 4); ink(c, '#d6dde4', 4);
    c.beginPath(); c.moveTo(-34, -78); c.lineTo(-34, -48); c.arc(-28, -48, 6, Math.PI, 0, true); c.lineTo(-22, -62); c.arc(-15, -62, 7, Math.PI, 0); c.lineTo(-8, -38); c.arc(-1, -38, 7, Math.PI, 0, true); c.lineTo(6, -78); c.closePath(); ink(c, col, 3);
  },
  barrel(c) {
    clipFill(c, () => { c.beginPath(); c.moveTo(-46, 0); c.quadraticCurveTo(-66, -62, -46, -124); c.lineTo(46, -124); c.quadraticCurveTo(66, -62, 46, 0); c.closePath(); }, '#a56a38', () => {
      c.strokeStyle = 'rgba(50,15,25,.45)'; c.lineWidth = 3; for (const x of [-30, -10, 10, 30]) { c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x * 1.35, -62, x, -124); c.stroke(); }
      c.fillStyle = '#5f6b78'; for (const y of [-112, -72, -22]) { c.fillRect(-70, y, 140, 11); c.strokeStyle = INK; c.lineWidth = 2.5; c.strokeRect(-70, y, 140, 11); } shine(c, -42, -108, 8, 96, 0.25);
    });
  },

  // ---------------- kitchen
  cake(c, r) {
    const w = r.range(150, 190); const cols = r.shuffle(['#f7b0c4', '#f6dc9a', '#a8683c']);
    [[w, 88], [w * 0.72, 78], [w * 0.44, 70]].reduce((y, [hw, h], i) => {
      clipFill(c, () => rrect(c, -hw, y - h, hw * 2, h, [10, 10, 2, 2]), cols[i], () => {
        c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-hw, y - h * 0.45, hw * 2, 9); c.fillStyle = 'rgba(80,20,40,.14)'; c.fillRect(hw * 0.45, y - h, hw, h);
        for (let k = 0; k < 26; k++) { c.save(); c.translate(r.range(-hw, hw), y - r.range(4, h - 24)); c.rotate(r() * 3); c.fillStyle = r.pick(['#e23f35', '#3fa7d6', '#f7c52b', '#58b947']); c.fillRect(-5, -1.6, 10, 3.2); c.restore(); }
        c.beginPath(); c.moveTo(-hw - 5, y - h - 5); c.lineTo(-hw - 5, y - h + 18); for (let x = -hw; x < hw + 10; x += 24) c.quadraticCurveTo(x + 6, y - h + 22 + r() * 18, x + 24, y - h + 16); c.lineTo(hw + 5, y - h - 5); c.closePath(); ink(c, '#fff7ea', 3);
      });
      return y - h;
    }, 0);
    const top = -236; ell(c, 0, top - 12, 17); ink(c, '#e23f35', 4); c.beginPath(); c.moveTo(1, top - 27); c.quadraticCurveTo(6, top - 46, 22, top - 50); c.lineWidth = 3.5; c.stroke(); ell(c, -5, top - 17, 4, 3); c.fillStyle = 'rgba(255,255,255,.7)'; c.fill();
  },
  cheese(c, r) {
    const w = r.range(130, 170); const h = r.range(120, 160);
    clipFill(c, () => { poly(c, [-w, 0, -w, -h * 0.45, w * 0.8, -h, w, -h * 0.9, w, 0]); }, '#f7c84a', () => {
      c.fillStyle = '#ffdf83'; poly(c, [-w, -h * 0.45, w * 0.8, -h, w, -h * 0.9, w, -h * 0.72, -w, -h * 0.28]); c.fill();
    });
    c.save(); c.globalCompositeOperation = 'destination-out'; const holes = [];
    for (let i = 0; i < 6; i++) { const x = r.range(-w * 0.7, w * 0.8); holes.push([x, -r.range(18, h * (0.45 + ((x + w) / (2 * w)) * 0.35)), r.range(13, 27)]); }
    for (const [x, y, q] of holes) { ell(c, x, y, q, q * 0.92); c.fillStyle = '#000'; c.fill(); }
    c.restore(); for (const [x, y, q] of holes) { ell(c, x, y, q, q * 0.92); ink(c, null, 4); }
  },
  burger(c, r) {
    const w = 118;
    rrect(c, -w, -38, w * 2, 38, [6, 6, 20, 20]); ink(c, '#dc9444', 4); rrect(c, -w - 6, -70, w * 2 + 12, 34, 14); ink(c, '#6d3b26', 4);
    poly(c, [-w, -72, -w + 40, -72, -w + 60, -48, -w + 90, -72, w - 60, -72, w - 34, -44, w, -72, w, -82, -w, -82]); ink(c, '#f7c52b', 3.5);
    rrect(c, -w + 4, -96, w * 2 - 8, 17, 6); ink(c, '#e23f35', 3.5);
    c.beginPath(); c.moveTo(-w - 10, -96); for (let x = -w - 10; x < w + 8; x += 23) c.quadraticCurveTo(x + 11, -82 - r() * 12, x + 23, -96); c.lineTo(w, -108); c.lineTo(-w, -108); c.closePath(); ink(c, '#7cc242', 3.5);
    clipFill(c, () => { c.beginPath(); c.moveTo(-w, -104); c.bezierCurveTo(-w, -200, w, -200, w, -104); c.closePath(); }, '#e8a24e', () => { c.fillStyle = 'rgba(255,240,190,.9)'; for (let i = 0; i < 13; i++) { ell(c, r.range(-w * 0.8, w * 0.8), -r.range(124, 170), 6, 3.4, r() * 3); c.fill(); } c.fillStyle = 'rgba(110,30,30,.16)'; c.fillRect(w * 0.4, -220, w, 130); });
  },
  melon(c) {
    clipFill(c, () => { c.beginPath(); c.arc(0, -128, 128, 0, Math.PI); c.closePath(); }, '#3f8f3f', () => {
      c.beginPath(); c.arc(0, -128, 113, 0, Math.PI); c.fillStyle = '#e9f2c0'; c.fill(); c.beginPath(); c.arc(0, -128, 103, 0, Math.PI); c.fillStyle = '#f2495c'; c.fill();
      c.fillStyle = INK; for (const [x, y] of [[-70, -108], [-35, -104], [0, -108], [36, -104], [70, -108], [-48, -78], [-14, -74], [22, -76], [52, -80], [-22, -46], [14, -44]]) { ell(c, x, y, 4, 6.5); c.fill(); }
    });
  },
  mug(c, r) {
    const col = r.pick(['#3fa7d6', '#e8402c', '#7b57b8']);
    c.beginPath(); c.arc(54, -58, 27, -1.5, 1.6); c.lineWidth = 20; c.strokeStyle = INK; c.stroke(); c.lineWidth = 12; c.strokeStyle = col; c.stroke();
    clipFill(c, () => rrect(c, -56, -112, 112, 112, [3, 3, 16, 16]), col, () => { shine(c, -45, -100, 10, 82, 0.45); c.fillStyle = 'rgba(20,10,50,.18)'; c.fillRect(22, -120, 60, 130); });
    ell(c, 0, -112, 54, 10); ink(c, '#5a3420', 4); c.fillStyle = '#fff'; c.font = '19px "Bowlby One",Impact,sans-serif'; c.textAlign = 'center';
    const [a, b] = r.pick([['WORLD’S', 'OK-EST BUG'], ['I HATE', 'MONDAYS'], ['BUZZ', 'OFF']]); c.fillText(a, -3, -62, 88); c.fillText(b, -3, -40, 88);
  },
  pancakes(c, r) {
    let y = 0; const n = r.int(4, 6);
    for (let i = 0; i < n; i++) { const w = r.range(98, 116); rrect(c, -w + r.range(-6, 6), y - 25, w * 2, 26, 13); ink(c, i % 2 ? '#e6a550' : '#f0bb69', 4); y -= 23; }
    c.beginPath(); c.moveTo(-80, y); c.quadraticCurveTo(0, y - 18, 84, y); c.lineTo(84, y + 40); c.arc(75, y + 40, 9, 0, Math.PI); c.lineTo(66, y + 12); c.lineTo(-38, y + 10); c.lineTo(-38, y + 54); c.arc(-48, y + 54, 10, 0, Math.PI); c.lineTo(-58, y + 9); c.closePath(); ink(c, '#a5501f', 3.5);
    c.save(); c.translate(6, y - 8); c.rotate(-0.08); rrect(c, -22, -22, 44, 24, 4); ink(c, '#ffe58a', 4); c.restore();
  },
  toast(c) {
    c.save(); c.rotate(0.12); clipFill(c, () => { c.beginPath(); c.moveTo(-62, 4); c.lineTo(-62, -94); c.bezierCurveTo(-92, -112, -78, -150, -40, -148); c.lineTo(40, -148); c.bezierCurveTo(78, -150, 92, -112, 62, -94); c.lineTo(62, 4); c.closePath(); }, '#c47a36', () => { rrect(c, -51, -136, 102, 130, 20); c.fillStyle = '#f2c987'; c.fill(); c.beginPath(); c.moveTo(-40, -96); c.bezierCurveTo(-50, -140, 50, -140, 38, -98); c.bezierCurveTo(48, -40, 20, -20, 10, -46); c.bezierCurveTo(-4, -20, -36, -24, -40, -96); c.fillStyle = '#c2314f'; c.fill(); shine(c, -26, -116, 30, 8, 0.45); }); c.restore();
  },

  // ---------------- compost
  apple(c) {
    c.save(); c.rotate(-0.14); c.beginPath(); c.moveTo(-46, 4); c.quadraticCurveTo(0, 14, 46, 4); c.quadraticCurveTo(10, -58, 48, -116); c.quadraticCurveTo(0, -136, -48, -116); c.quadraticCurveTo(-12, -58, -46, 4); c.closePath(); ink(c, '#f3e2b0', 4);
    c.beginPath(); c.moveTo(-52, -114); c.quadraticCurveTo(0, -146, 52, -114); c.quadraticCurveTo(30, -100, 0, -104); c.quadraticCurveTo(-30, -100, -52, -114); ink(c, '#e23f35', 4); c.beginPath(); c.moveTo(-50, 2); c.quadraticCurveTo(0, 26, 50, 2); c.quadraticCurveTo(0, -16, -50, 2); ink(c, '#c93434', 4);
    for (const s of [-1, 1]) { ell(c, s * 7, -56, 4, 8, s * 0.3); ink(c, '#6f4420', 2); } c.beginPath(); c.moveTo(0, -126); c.quadraticCurveTo(2, -148, 14, -158); c.lineWidth = 6; c.stroke(); c.restore();
  },
  banana(c) {
    for (const [a, l] of [[-1.05, 110], [0.95, 118], [-0.35, 84]]) { c.save(); c.translate(0, -76); c.rotate(a); c.beginPath(); c.moveTo(-15, 0); c.quadraticCurveTo(-30, l * 0.5, -6, l * 0.72); c.quadraticCurveTo(24, l * 0.5, 16, 0); c.closePath(); ink(c, '#f7d23e', 4); c.fillStyle = '#8f6a24'; for (let i = 0; i < 3; i++) { ell(c, -6 + i * 5, 18 + i * 15, 4, 2.5); c.fill(); } c.restore(); }
    c.beginPath(); c.moveTo(-17, -68); c.quadraticCurveTo(-18, -104, -6, -116); c.lineTo(7, -116); c.quadraticCurveTo(17, -100, 17, -68); c.closePath(); ink(c, '#f7d23e', 4); rrect(c, -8, -126, 16, 14, 2); ink(c, '#6f5220', 3.5);
  },
  eggshell(c) {
    clipFill(c, () => { c.beginPath(); c.moveTo(-62, -52); c.bezierCurveTo(-62, 18, 62, 18, 62, -52); c.lineTo(44, -70); c.lineTo(27, -48); c.lineTo(8, -76); c.lineTo(-12, -50); c.lineTo(-32, -74); c.lineTo(-46, -54); c.closePath(); }, '#f4ead8', () => { c.fillStyle = 'rgba(70,40,90,.16)'; c.fillRect(14, -80, 60, 100); shine(c, -46, -44, 10, 30, 0.8); });
  },
  tin(c, r) {
    c.save(); c.rotate(r.range(-0.12, 0.12)); clipFill(c, () => rrect(c, -40, -102, 80, 106, 5), '#c0c8d2', () => { c.fillStyle = r.pick(['#e8402c', '#2f9fd0', '#5fae3c']); c.fillRect(-50, -84, 100, 70); c.fillStyle = 'rgba(20,10,50,.18)'; c.fillRect(16, -110, 40, 120); });
    c.fillStyle = '#fff'; c.font = '18px "Bowlby One",Impact,sans-serif'; c.textAlign = 'center'; const [a, b] = r.pick([['BEANS', '(OLD)'], ['MYSTERY', 'MEAT'], ['SOUP', 'OF DOOM']]); c.fillText(a, 0, -52, 70); c.fillText(b, 0, -32, 70);
    c.save(); c.translate(-38, -102); c.rotate(-0.95); rrect(c, 0, -5, 78, 8, 4); ink(c, '#dfe5ea', 4); c.restore(); c.restore();
  },
  fishbone(c) {
    c.save(); c.translate(-14, -34); c.rotate(-0.32); limb(c, (g) => { g.moveTo(-88, 0); g.lineTo(62, 0); }, 11, '#f7f0dc', 4); for (let i = 0; i < 5; i++) { const h = 40 - Math.abs(i - 3) * 7; limb(c, (g) => { g.moveTo(-54 + i * 24, -h); g.quadraticCurveTo(-44 + i * 24, 0, -54 + i * 24, h * 0.8); }, 8, '#f7f0dc', 3.5); }
    poly(c, [-84, 0, -118, -32, -108, 0, -118, 30]); ink(c, '#f7f0dc', 4); c.beginPath(); c.moveTo(56, -34); c.quadraticCurveTo(116, -26, 122, 6); c.quadraticCurveTo(90, 30, 56, 32); c.closePath(); ink(c, '#f7f0dc', 4); ell(c, 80, -8, 9); ink(c, '#fff', 3); c.beginPath(); c.moveTo(76, -12); c.lineTo(84, -4); c.moveTo(84, -12); c.lineTo(76, -4); c.lineWidth = 3; c.stroke(); c.restore();
  },
  pizza(c, r) {
    c.save(); c.rotate(-0.2); clipFill(c, () => { c.beginPath(); c.moveTo(-104, 0); c.lineTo(84, -52); c.lineTo(94, 36); c.closePath(); }, '#f7c84a', () => { c.fillStyle = '#d63a34'; for (const [x, y] of [[-34, -6], [14, 4], [40, -22], [58, 14]]) { ell(c, x, y, 14); ink(c, '#d63a34', 2.5); } c.fillStyle = '#7a9f4a'; for (let i = 0; i < 9; i++) { ell(c, r.range(-60, 80), r.range(-30, 24), 5, 3, r() * 3); c.fill(); } }); limb(c, (g) => { g.moveTo(84, -56); g.quadraticCurveTo(98, -8, 92, 40); }, 20, '#d99142', 4); c.restore();
  },
  oldboot(c) { // discarded wellington
    clipFill(c, () => { c.beginPath(); c.moveTo(-50, -150); c.lineTo(16, -150); c.lineTo(18, -62); c.quadraticCurveTo(84, -58, 86, -8); c.lineTo(-50, -8); c.closePath(); }, '#3f8f5a', () => { shine(c, -38, -138, 10, 110, 0.35); c.fillStyle = 'rgba(20,10,50,.16)'; c.fillRect(-4, -160, 30, 100); });
    rrect(c, -56, -166, 78, 20, 5); ink(c, '#f7c52b', 4); rrect(c, -56, -14, 148, 16, 5); ink(c, '#2c4a3c', 4);
  },
};
