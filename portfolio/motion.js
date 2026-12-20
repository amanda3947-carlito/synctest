/* Card hover motion. Each card art with data-motion="<name>" gets a timeline
   from TIMELINES. Hover or keyboard focus plays it once and holds the last
   frame; leaving eases everything back to rest. Positions are Figma px on the
   502px card stage, multiplied by u (rendered px per Figma px). */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const canHover = matchMedia('(hover: hover)');

  const EASE_SCROLL = 'cubic-bezier(.65, 0, .35, 1)';
  const EASE_POP = 'cubic-bezier(.34, 1.56, .64, 1)';
  const EASE_OUT = 'cubic-bezier(.22, 1, .36, 1)';
  const RETURN_MS = 450;

  /* Keyframes on an absolute timeline: [[ms, props, easing?], ...] */
  function track(el, total, frames) {
    const keyframes = frames.map(([ms, props, easing]) => ({ ...props, offset: ms / total, easing: easing || 'linear' }));
    if (keyframes[0].offset > 0) keyframes.unshift({ ...frames[0][1], offset: 0 });
    if (keyframes.at(-1).offset < 1) keyframes.push({ ...frames.at(-1)[1], offset: 1 });
    return el.animate(keyframes, { duration: total, fill: 'forwards' });
  }

  /* ---------- Bumble ---------- */
  // Figma 913:3251 waveform bar heights, in order
  const WAVE = [8,16,12,8,4,8,12,16,24,32,24,16,8,4,8,16,24,32,24,16,8,4,8,16,24,16,8,4,8,16,24,16,16,16,8,4,4,8,12,8,12,24,32,16,8,16,32,24,16,16,32,24,16,16,8,16,32,8,4,20,4,4,8,8,20,24,16,20,24,16,30,32,28,24,16,8,16,24,20,16,8,8,4,16,12,20,24,32,20,12,8,4,4,4,4,4,4,4,8,12,12];
  const HEART = 'M44.3979 27.2891C44.3979 36.5041 30.738 43.9629 30.1563 44.271C30.0029 44.3535 29.8316 44.3966 29.6575 44.3966C29.4834 44.3966 29.312 44.3535 29.1587 44.271C28.5769 43.9629 14.917 36.5041 14.917 27.2891C14.9195 25.1252 15.7799 23.0507 17.3097 21.5205C18.8394 19.9904 20.9135 19.1298 23.0769 19.1273C25.7947 19.1273 28.1742 20.2963 29.6575 22.2722C31.1407 20.2963 33.5202 19.1273 36.238 19.1273C38.4014 19.1298 40.4755 19.9904 42.0052 21.5205C43.535 23.0507 44.3955 25.1252 44.3979 27.2891Z';
  // Little hearts out of the top of the button: x drift, rise, tilt, size, colour
  const BURST = [[-44, 78, -24, .8, '#000'], [-18, 104, -8, 1, '#fff'], [8, 118, 6, .9, '#000'], [32, 98, 18, 1.1, '#fff'], [54, 72, 28, .75, '#000'], [-64, 52, -34, .6, '#fff'], [68, 48, 36, .6, '#000']];

  function setupBumble(card) {
    const bars = WAVE.map(h => `<i style="--h:${h}"></i>`).join('');
    card.querySelectorAll('.voice__bars').forEach(b => { b.innerHTML = bars; });
    card.querySelector('.v-bumble__burst').innerHTML = BURST.map(([, , , , c]) =>
      `<svg viewBox="14 18 31 27"><path fill="${c}" d="${HEART}"/></svg>`).join('');
  }

  /* Beats (ms): 0-1300 grid scrolls up to the voice card (slow enough to read),
     1300-1600 card zooms in, 1600-2900 audio plays, 2600-3300 keep scrolling to
     the heart, 3200-3800 one heartbeat, 3800-4100 press, 3930-4920 like burst,
     4050-4550 "Make your Move". */
  const BUMBLE_MS = 4950;
  function playBumble(card, u) {
    const T = BUMBLE_MS;
    const q = s => card.querySelector(s);
    const toVoice = `translateY(${-475.5 * u}px)`;   // voice card centred in the 339 window
    const toHeart = `translateY(${-719.5 * u}px)`;   // heart + "Make your Move" centred
    const anims = [
      track(q('.v-bumble__stage'), T, [
        [0, { transform: 'translateY(0px)' }, EASE_SCROLL],
        [1300, { transform: toVoice }],
        [2600, { transform: toVoice }, EASE_SCROLL],
        [3300, { transform: toHeart }],
      ]),
      track(q('.v-bumble__voice'), T, [
        [1300, { transform: 'scale(1)' }, EASE_POP],
        [1600, { transform: 'scale(1.08)' }],
      ]),
      track(q('.voice__icon-play'), T, [[1600, { opacity: 1 }], [1700, { opacity: 0 }], [2900, { opacity: 0 }], [3000, { opacity: 1 }]]),
      track(q('.voice__icon-pause'), T, [[1600, { opacity: 0 }], [1700, { opacity: 1 }], [2900, { opacity: 1 }], [3000, { opacity: 0 }]]),
      track(q('.voice__bars--fill'), T, [
        [1600, { clipPath: 'inset(0 100% 0 0)' }],
        [2900, { clipPath: 'inset(0 0% 0 0)' }],
      ]),
      track(q('.v-bumble__heart'), T, [
        [3200, { transform: 'scale(1)' }, 'ease-out'],
        [3500, { transform: 'scale(1.18)' }, 'ease-in'],
        [3800, { transform: 'scale(1)' }, 'ease-in'],
        [3900, { transform: 'scale(.84)' }, EASE_POP],
        [4100, { transform: 'scale(1)' }],
      ]),
      track(q('.v-bumble__cta'), T, [
        [4050, { opacity: 0, transform: `translateY(${10 * u}px)` }, EASE_OUT],
        [4550, { opacity: 1, transform: 'translateY(0px)' }],
      ]),
    ];
    card.querySelectorAll('.v-bumble__burst svg').forEach((svg, i) => {
      const [dx, rise, tilt, size] = BURST[i];
      const start = 3930 + i * 40;
      anims.push(track(svg, T, [
        [start, { opacity: 0, transform: `translate(0px, 0px) scale(${.3 * size})` }, EASE_OUT],
        [start + 200, { opacity: 1, transform: `translate(${dx * .4 * u}px, ${-rise * .4 * u}px) rotate(${tilt * .5}deg) scale(${size})` }, 'ease-in'],
        [start + 750, { opacity: 0, transform: `translate(${dx * u}px, ${-rise * u}px) rotate(${tilt}deg) scale(${size * .8})` }],
      ]));
    });
    return anims;
  }

  /* ---------- Chase / finn: rate a transaction ---------- */
  /* Beats (ms): 200-700 faces zoom in one after another, 800-1100 the smile is
     picked up (grows, the others settle), 1100-2100 it swipes up while the
     colour circle fills from under it (1150-2300), 2100-2500 it sets down. */
  const FINN_MS = 2500;
  const FINN_FILL_FROM = u => `circle(${38 * u}px at ${390.3 * u}px ${237.5 * u}px)`;  // face-sized, under the smile
  const FINN_FILL_TO = u => `circle(${288.5 * u}px at ${426.9 * u}px ${160.4 * u}px)`; // the Figma circle
  const EASE_SWIPE = 'cubic-bezier(.3, 0, .2, 1)';
  function playFinn(card, u) {
    const T = FINN_MS;
    const [frustrated, neutral, smile] = card.querySelectorAll('.v-finn__face');
    const up = `translateY(${-91.2 * u}px)`;  // row (237.5) to the Figma smile position (146.3)
    const settle = (el, delay) => track(el, T, [
      [200 + delay, { transform: 'scale(1)' }, EASE_POP],
      [550 + delay, { transform: 'scale(1.1)' }],
      [800, { transform: 'scale(1.1)' }, EASE_OUT],
      [1100, { transform: 'scale(1)' }],
    ]);
    return [
      settle(frustrated, 0),
      settle(neutral, 80),
      track(smile, T, [
        [360, { transform: 'translateY(0px) scale(1)' }, EASE_POP],
        [710, { transform: 'translateY(0px) scale(1.1)' }],
        [800, { transform: 'translateY(0px) scale(1.1)' }, EASE_OUT],
        [1100, { transform: 'translateY(0px) scale(1.22)' }, EASE_SWIPE],
        [2100, { transform: `${up} scale(1.22)` }, EASE_POP],
        [2500, { transform: `${up} scale(1)` }],
      ]),
      track(card.querySelector('.v-finn__fill'), T, [
        [1150, { clipPath: FINN_FILL_FROM(u) }, EASE_OUT],
        [2300, { clipPath: FINN_FILL_TO(u) }],
      ]),
    ];
  }

  /* ---------- Facebook: the ad expands ---------- */
  /* After Figma prototype 996:71933 to 996:72023, slowed to sit with the other cards.
     Beats (ms): 700 start, 700-1700 the UFI slides down 145 and uncovers the product
     row behind it, in step; 700-1200 Shop now turns gold; 700-1900 the camera follows,
     rising 100 and pulling back to .94 (about the card's centre) so the gold button and
     the bottom of the unit both stay in frame. */
  const FB_START = 700, FB_EXPAND = 1000, FB_BUTTON = 500, FB_CAMERA = 1200;
  function playFb(card) {
    const u = card.clientWidth / 500;   // this stage is 500 wide in Figma
    const T = FB_START + FB_CAMERA;
    const q = s => card.querySelector(s);
    const done = FB_START + FB_EXPAND;
    return [
      track(q('.v-fb__ufi'), T, [[FB_START, { transform: 'translateY(0px)' }, EASE_SCROLL], [done, { transform: `translateY(${145 * u}px)` }]]),
      track(q('.v-fb__products'), T, [[FB_START, { clipPath: 'inset(0px 0px 100% 0px)' }, EASE_SCROLL], [done, { clipPath: 'inset(0px 0px 0% 0px)' }]]),
      track(q('.v-fb__shot'), T, [[FB_START, { transform: 'translateY(0px) scale(1)' }, EASE_SCROLL], [T, { transform: `translateY(${-100 * u}px) scale(.94)` }]]),
      track(q('.v-fb__btn'), T, [[FB_START, { backgroundColor: '#ffffff', color: '#050505' }, 'ease-in-out'], [FB_START + FB_BUTTON, { backgroundColor: '#b39f5f', color: '#f3f3f3' }]]),
    ];
  }

  /* ---------- aux: make it a mixtape ---------- */
  /* Beats (ms): 0-900 list scrolls to "Make it a mixtape", 1000-1250 its plus is
     tapped, 1150-1600 the list dims and the search field zooms up out of the row
     to fill the card, 1700-2480 "Summer Walker" is typed, 2600-2900 the track
     shows under the field, 3050-3250 it is tapped, 3300-3600 the zoom lets go
     (field out, dim off, a slot opens), 3400-4020 the track drops into the list,
     4050-4330 its "Your add" badge pops and the motion ends there.
     The drop's lift shadow, curve and overshoot are the aux app's own (sync/main.js). */
  const AUX_MS = 4500;
  const EASE_DROP = 'cubic-bezier(.3, .7, .15, 1)';
  const SHADOW_LIFT = '0 22px 40px -6px rgba(12,12,13,.18), 0 6px 10px -4px rgba(12,12,13,.08)';
  const AUX_SCROLL = 128;   // brings the "Make it a mixtape" row (top 381) up to 253
  const AUX_ROW = 80;       // row pitch: 70 + 10 gap
  const AUX_FIELD_FROM = 168;  // field centre (120) down to the row's centre (288)
  const AUX_ZOOM = 1.3;
  const AUX_PICK = -78;     // track shown under the zoomed field: centre 210 vs its slot centre 288
  const AUX_PICK_SCALE = 1.15;
  function playAux(card, u) {
    const T = AUX_MS;
    const q = sel => card.querySelector(sel);
    const scroll = el => track(el, T, [
      [0, { transform: 'translateY(0px)' }, EASE_SCROLL],
      [900, { transform: `translateY(${-AUX_SCROLL * u}px)` }],
    ]);
    const picked = (dy, k) => `translateY(${dy * u}px) scale(${k})`;

    // typing: each letter appears in turn and the caret steps to its right edge
    const chars = [...card.querySelectorAll('.v-aux__typed i')];
    const TYPE_AT = 1700, TYPE_STEP = 60;
    const caretFrames = [[1550, { opacity: 0, transform: 'translateX(0px)' }], [1600, { opacity: 1, transform: 'translateX(0px)' }, 'steps(1, end)']];
    chars.forEach((c, i) => caretFrames.push([TYPE_AT + i * TYPE_STEP, { opacity: 1, transform: `translateX(${c.offsetLeft + c.offsetWidth}px)` }, 'steps(1, end)']));
    const caretX = caretFrames.at(-1)[1].transform;
    caretFrames.push([2650, { opacity: 0, transform: caretX }, 'steps(1, end)'], [2800, { opacity: 1, transform: caretX }, 'steps(1, end)'], [2960, { opacity: 0, transform: caretX }]);

    return [
      scroll(q('.v-aux__tracks')),
      // "Make it a mixtape": pressed, then slides down a row to make room
      track(q('.v-aux__make'), T, [
        [1000, { transform: 'translateY(0px) scale(1)' }, 'ease-out'],
        [1100, { transform: 'translateY(0px) scale(.97)' }, EASE_POP],
        [1250, { transform: 'translateY(0px) scale(1)' }],
        [3300, { transform: 'translateY(0px) scale(1)' }, EASE_OUT],
        [3550, { transform: `translateY(${AUX_ROW * u}px) scale(1)` }],
      ]),
      track(q('.v-aux__make .v-aux__btn'), T, [
        [1000, { transform: 'scale(1)' }, 'ease-out'], [1100, { transform: 'scale(.8)' }, EASE_POP], [1250, { transform: 'scale(1)' }],
      ]),
      track(q('.v-aux__dim'), T, [[1150, { opacity: 0 }, EASE_OUT], [1500, { opacity: 1 }], [3300, { opacity: 1 }, EASE_OUT], [3600, { opacity: 0 }]]),
      // the field comes up out of the row and zooms to fill the card, then lets go
      track(q('.v-aux__field'), T, [
        [1150, { opacity: 0, transform: `translateY(${AUX_FIELD_FROM * u}px) scale(1)` }, EASE_OUT],
        [1300, { opacity: 1, transform: `translateY(${AUX_FIELD_FROM * .6 * u}px) scale(1.1)` }, EASE_OUT],
        [1600, { opacity: 1, transform: `translateY(0px) scale(${AUX_ZOOM})` }],
        [3300, { opacity: 1, transform: `translateY(0px) scale(${AUX_ZOOM})` }, EASE_OUT],
        [3550, { opacity: 0, transform: `translateY(${-12 * u}px) scale(${AUX_ZOOM + .08})` }],
      ]),
      track(q('.v-aux__placeholder'), T, [[TYPE_AT - 1, { opacity: 1 }], [TYPE_AT, { opacity: 0 }]]),
      track(q('.v-aux__caret'), T, caretFrames),
      ...chars.map((c, i) => track(c, T, [[TYPE_AT + i * TYPE_STEP - 1, { opacity: 0 }], [TYPE_AT + i * TYPE_STEP, { opacity: 1 }]])),
      track(q('.v-aux__slot'), T, [[3350, { opacity: 0 }], [3500, { opacity: 1 }], [4019, { opacity: 1 }], [4020, { opacity: 0 }]]),
      // the track shows under the field and is tapped...
      track(q('.v-aux__pill'), T, [
        [2600, { opacity: 0, transform: picked(AUX_PICK + 10, AUX_PICK_SCALE), boxShadow: SHADOW_LIFT }, EASE_OUT],
        [2900, { opacity: 1, transform: picked(AUX_PICK, AUX_PICK_SCALE), boxShadow: SHADOW_LIFT }],
        [3050, { opacity: 1, transform: picked(AUX_PICK, AUX_PICK_SCALE), boxShadow: SHADOW_LIFT }, 'ease-out'],
        [3150, { opacity: 1, transform: picked(AUX_PICK, AUX_PICK_SCALE - .05), boxShadow: SHADOW_LIFT }, EASE_POP],
        [3300, { opacity: 1, transform: picked(AUX_PICK, AUX_PICK_SCALE), boxShadow: SHADOW_LIFT }],
      ]),
      // ...then drops into the slot with the app's soft overshoot (one easing over the whole drop, as the app does)
      q('.v-aux__pill').animate([
        { transform: picked(AUX_PICK, AUX_PICK_SCALE), boxShadow: SHADOW_LIFT },
        { transform: picked(-6, 1.02), boxShadow: '0 10px 18px -6px rgba(12,12,13,.12)', offset: .78 },
        { transform: picked(2, 1), boxShadow: '0 2px 4px -2px rgba(12,12,13,.05)', offset: .92 },
        { transform: picked(0, 1), boxShadow: '0 0 0 0 rgba(12,12,13,0)' },
      ], { duration: 620, delay: 3400, easing: EASE_DROP, fill: 'forwards' }),
      // "Your add" badge pops once it has landed (the app's badge-pop)
      track(q('.v-aux__badge'), T, [
        [4050, { opacity: 0, transform: 'scale(.4)' }, 'cubic-bezier(.2, .8, .2, 1)'],
        [4330, { opacity: 1, transform: 'scale(1.12)' }, 'cubic-bezier(.2, .8, .2, 1)'],
        [4450, { opacity: 1, transform: 'scale(1)' }],
      ]),
    ];
  }

  const TIMELINES = {
    bumble: { setup: setupBumble, play: playBumble },
    fb: { play: playFb },
    finn: { play: playFinn },
    aux: { play: playAux, unit: card => card.querySelector('.v-aux__stage').clientWidth / 502 },  // its 502 stage sits inside the wider sky
  };

  /* ---------- Controller ---------- */
  function bind(card) {
    const tl = TIMELINES[card.dataset.motion];
    if (!tl) return;
    tl.setup?.(card);
    const link = card.closest('.card__link');  // an <a>, or the aux row's <div> while it's coming soon
    let running = [];
    let returning = [];

    const play = () => {
      if (reduce.matches || running.length) return;
      returning.forEach(a => a.cancel());
      returning = [];
      running = tl.play(card, tl.unit ? tl.unit(card) : card.clientWidth / 502);
    };

    const rest = () => {
      if (!running.length) return;
      // Freeze where each element is, drop the timeline, then ease from there to its CSS rest state
      const from = running.map(a => {
        const cs = getComputedStyle(a.effect.target);
        return { el: a.effect.target, f: { transform: cs.transform, opacity: cs.opacity, clipPath: cs.clipPath, backgroundColor: cs.backgroundColor, color: cs.color } };
      });
      running.forEach(a => a.cancel());
      running = [];
      returning = from.map(({ el, f }) => {
        const cs = getComputedStyle(el);
        // pieces that are hidden at rest (sheets, pills, badges) get out of the way quickly
        const quick = cs.opacity === '0' && f.opacity !== '0';
        return el.animate([f, { transform: quick ? f.transform : cs.transform, opacity: cs.opacity, clipPath: cs.clipPath, backgroundColor: cs.backgroundColor, color: cs.color }], { duration: quick ? 160 : RETURN_MS, easing: EASE_OUT });
      });
    };

    // Touch screens can't hover: play once as the card scrolls into view and hold the end frame
    if (!canHover.matches && 'IntersectionObserver' in window) {
      const seen = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) { seen.disconnect(); play(); }
      }, { threshold: .6 });
      seen.observe(card);
    }
    link.addEventListener('mouseenter', () => canHover.matches && play());
    // on touch screens the end frame stays put once played
    link.addEventListener('mouseleave', () => canHover.matches && rest());
    link.addEventListener('focus', () => link.matches(':focus-visible') && play());
    link.addEventListener('blur', () => canHover.matches && rest());
  }

  document.querySelectorAll('[data-motion]').forEach(bind);
})();
