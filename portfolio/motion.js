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

  /* Beats (ms): 0-700 grid scrolls up to the voice card, 700-1000 card zooms in,
     1000-2300 audio plays, 2000-2700 keep scrolling to the heart, 2600-3200
     heartbeat, 3200-3500 press, 3330-4330 like burst, 3450-3950 "Make your Move". */
  const BUMBLE_MS = 4350;
  function playBumble(card, u) {
    const T = BUMBLE_MS;
    const q = s => card.querySelector(s);
    const toVoice = `translateY(${-475.5 * u}px)`;   // voice card centred in the 339 window
    const toHeart = `translateY(${-719.5 * u}px)`;   // heart + "Make your Move" centred
    const anims = [
      track(q('.v-bumble__stage'), T, [
        [0, { transform: 'translateY(0px)' }, EASE_SCROLL],
        [700, { transform: toVoice }],
        [2000, { transform: toVoice }, EASE_SCROLL],
        [2700, { transform: toHeart }],
      ]),
      track(q('.v-bumble__voice'), T, [
        [700, { transform: 'scale(1)' }, EASE_POP],
        [1000, { transform: 'scale(1.08)' }],
      ]),
      track(q('.voice__icon-play'), T, [[1000, { opacity: 1 }], [1100, { opacity: 0 }], [2300, { opacity: 0 }], [2400, { opacity: 1 }]]),
      track(q('.voice__icon-pause'), T, [[1000, { opacity: 0 }], [1100, { opacity: 1 }], [2300, { opacity: 1 }], [2400, { opacity: 0 }]]),
      track(q('.voice__bars--fill'), T, [
        [1000, { clipPath: 'inset(0 100% 0 0)' }],
        [2300, { clipPath: 'inset(0 0% 0 0)' }],
      ]),
      track(q('.v-bumble__heart'), T, [
        [2600, { transform: 'scale(1)' }, 'ease-out'],
        [2750, { transform: 'scale(1.12)' }, 'ease-in'],
        [2880, { transform: 'scale(1)' }, 'ease-out'],
        [3030, { transform: 'scale(1.18)' }, 'ease-in'],
        [3200, { transform: 'scale(1)' }, 'ease-in'],
        [3300, { transform: 'scale(.84)' }, EASE_POP],
        [3500, { transform: 'scale(1)' }],
      ]),
      track(q('.v-bumble__cta'), T, [
        [3450, { opacity: 0, transform: `translateY(${10 * u}px)` }, EASE_OUT],
        [3950, { opacity: 1, transform: 'translateY(0px)' }],
      ]),
    ];
    card.querySelectorAll('.v-bumble__burst svg').forEach((svg, i) => {
      const [dx, rise, tilt, size] = BURST[i];
      const start = 3330 + i * 40;
      anims.push(track(svg, T, [
        [start, { opacity: 0, transform: `translate(0px, 0px) scale(${.3 * size})` }, EASE_OUT],
        [start + 200, { opacity: 1, transform: `translate(${dx * .4 * u}px, ${-rise * .4 * u}px) rotate(${tilt * .5}deg) scale(${size})` }, 'ease-in'],
        [start + 750, { opacity: 0, transform: `translate(${dx * u}px, ${-rise * u}px) rotate(${tilt}deg) scale(${size * .8})` }],
      ]));
    });
    return anims;
  }

  const TIMELINES = { bumble: { setup: setupBumble, play: playBumble } };

  /* ---------- Controller ---------- */
  function bind(card) {
    const tl = TIMELINES[card.dataset.motion];
    if (!tl) return;
    tl.setup?.(card);
    const link = card.closest('a');
    let running = [];
    let returning = [];

    const play = () => {
      if (reduce.matches || running.length) return;
      returning.forEach(a => a.cancel());
      returning = [];
      running = tl.play(card, card.clientWidth / 502);
    };

    const rest = () => {
      if (!running.length) return;
      // Freeze where each element is, drop the timeline, then ease from there to its CSS rest state
      const from = running.map(a => {
        const cs = getComputedStyle(a.effect.target);
        return { el: a.effect.target, f: { transform: cs.transform, opacity: cs.opacity, clipPath: cs.clipPath } };
      });
      running.forEach(a => a.cancel());
      running = [];
      returning = from.map(({ el, f }) => {
        const cs = getComputedStyle(el);
        return el.animate([f, { transform: cs.transform, opacity: cs.opacity, clipPath: cs.clipPath }], { duration: RETURN_MS, easing: EASE_OUT });
      });
    };

    link.addEventListener('mouseenter', () => canHover.matches && play());
    link.addEventListener('mouseleave', rest);
    link.addEventListener('focus', () => link.matches(':focus-visible') && play());
    link.addEventListener('blur', rest);
  }

  document.querySelectorAll('[data-motion]').forEach(bind);
})();
