    // ---------------------------------------------------------------------------------------------
    // The salon.
    //
    // A room, not a text box. The author speaks (or writes one line); the host decides who is
    // addressed, brings people in, and the guests answer out loud. Every word that is meant for the
    // page is written into the note by the capture page's own callbacks, so the note stays the only
    // container — this view is the room around it.
    //
    // It shares nothing with dictation except the pure transcription route: the microphone here is
    // the salon's own, its transcript goes to the room, and the dictation microphone in the footer is
    // untouched. That is the point of the split.
    // ---------------------------------------------------------------------------------------------

    const SALON_SPEECH = { zh: 'zh-CN', en: 'en-US' }
    const SALON_ROOM_MAX = 5
    const SALON_HEAR_MS = 2000

      const SALON_STYLES = `
      .dshn-salon-mask {
        position: fixed; inset: 0; z-index: 90; display: flex; padding: 0;
        background: var(--dsw-alias-bg-base);
      }
      .dshn-salon {
        --salon-ink: #2a2440;
        --salon-paper: #fff8ee;
        --salon-blue: #7da8fa;
        --salon-blue-deep: #4e8bf5;
        --salon-pink: #ff9dbb;
        position: relative; display: flex; flex-direction: column; width: 100%; height: 100%;
        padding-top: 42px;
        overflow: hidden; background:
          radial-gradient(90% 60% at 50% 100%, rgba(255, 178, 140, 0.1), transparent 62%),
          linear-gradient(180deg, #161c33 0%, #1c2444 42%, #2a2145 100%);
      }
      .dshn-salon-head {
        position: relative; z-index: 4; display: flex; align-items: center; justify-content: space-between; gap: 16px;
        padding: 16px 22px 12px;
      }
      .dshn-salon-title { font-size: 15px; font-weight: 650; color: #f2f5ff; letter-spacing: 0.03em; text-shadow: 0 2px 12px rgba(4, 6, 18, 0.6); }
      .dshn-salon-sub { margin-top: 3px; font-size: 12px; color: #b9c6f2; opacity: 0.85; }
      .dshn-salon-head-actions { display: flex; gap: 6px; }
      .dshn-salon-icon {
        display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px;
        border-radius: 10px; border: 1px solid rgba(190, 205, 255, 0.18); background: rgba(18, 23, 44, 0.45); cursor: pointer;
        color: #cbd6ff; font-size: 16px; line-height: 1;
      }
      .dshn-salon-icon:hover { background: rgba(125, 168, 250, 0.18); color: #fff; }

      /* ---- the room: anime twilight, built from planes, not from a canvas ---- */
      .dshn-salon-scene {
        position: relative; flex: 1; min-height: 0; overflow: hidden;
        perspective: 1000px; perspective-origin: 50% 42%;
      }
      .dshn-salon-backwall {
        position: absolute; left: 0; right: 0; top: 0; bottom: 30%;
        border-radius: 0;
        background:
          radial-gradient(56% 44% at 50% 6%, rgba(255, 206, 158, 0.18), transparent 66%),
          radial-gradient(38% 32% at 16% 30%, rgba(125, 168, 250, 0.14), transparent 72%),
          radial-gradient(40% 34% at 86% 26%, rgba(255, 157, 187, 0.1), transparent 72%),
          linear-gradient(180deg, #171d37 0%, #1f2547 46%, #33284c 78%, #3a2a42 100%);
        box-shadow: inset 0 0 140px rgba(6, 8, 22, 0.72);
        transform: none;
      }
      /* wainscot: indigo wood panels along the bottom of the wall */
      .dshn-salon-backwall::after {
        content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 26%;
        background:
          repeating-linear-gradient(90deg, rgba(0, 0, 0, 0.42) 0 2px, transparent 2px 74px),
          linear-gradient(180deg, hsl(248 18% 18%), hsl(246 16% 10%));
        border-top: 2px solid rgba(180, 200, 255, 0.14);
        box-shadow: inset 0 12px 30px rgba(0, 0, 0, 0.35);
      }
      /* the window: night sky, a moon, a few stars, two mullions and a curtain */
      .dshn-salon-window {
        position: absolute; right: 12%; top: 9%; width: 210px; height: 260px; z-index: 1;
        border-radius: 90px 90px 6px 6px / 110px 110px 6px 6px;
        border: 6px solid rgba(74, 60, 92, 0.9);
        background:
          radial-gradient(circle at 68% 28%, #fff6de 0 18px, rgba(255, 240, 200, 0.5) 19px, transparent 44px),
          radial-gradient(circle at 68% 28%, rgba(255, 246, 222, 0.22), transparent 62%),
          radial-gradient(2px 2px at 22% 30%, #fff 40%, transparent 60%),
          radial-gradient(2px 2px at 40% 18%, #fff 40%, transparent 60%),
          radial-gradient(1.6px 1.6px at 30% 58%, #dfe8ff 40%, transparent 60%),
          radial-gradient(1.8px 1.8px at 56% 72%, #fff 40%, transparent 60%),
          radial-gradient(1.4px 1.4px at 78% 52%, #ffe9c9 40%, transparent 60%),
          linear-gradient(180deg, #101732 0%, #1b2550 46%, #3d3566 82%, #6a4a63 100%);
        box-shadow: 0 0 40px rgba(125, 168, 250, 0.22), inset 0 0 40px rgba(10, 14, 32, 0.7);
      }
      .dshn-salon-window::before {
        content: ''; position: absolute; inset: 0;
        background:
          linear-gradient(90deg, transparent 47.5%, rgba(70, 60, 92, 0.9) 47.5% 52.5%, transparent 52.5%),
          linear-gradient(180deg, transparent 38%, rgba(70, 60, 92, 0.9) 38% 41%, transparent 41%);
      }
      .dshn-salon-curtain {
        position: absolute; z-index: 2; top: 9%; right: 7.2%; width: 30px; height: 258px;
        border-radius: 3px 3px 22px 22px;
        background:
          repeating-linear-gradient(90deg, rgba(255, 190, 214, 0.34) 0 4px, rgba(150, 86, 128, 0.22) 4px 9px, rgba(255, 220, 236, 0.18) 9px 13px),
          linear-gradient(90deg, rgba(255, 157, 187, 0.42), rgba(120, 70, 116, 0.5));
        filter: blur(0.3px);
        transform: rotate(1.4deg);
        box-shadow: -4px 0 18px rgba(0, 0, 0, 0.28);
      }
      .dshn-salon-motes { position: absolute; inset: 0; z-index: 1; pointer-events: none; overflow: hidden; }
      .dshn-salon-motes span {
        position: absolute; bottom: -10px; width: 4px; height: 4px; border-radius: 50%;
        background: radial-gradient(circle, #fff8e0, rgba(255, 214, 160, 0.2) 60%, transparent 70%);
        opacity: 0; animation: salonMote var(--dur, 16s) linear infinite; animation-delay: var(--delay, 0s);
      }
      @keyframes salonMote {
        0% { transform: translateY(0) translateX(0) scale(0.7); opacity: 0; }
        12% { opacity: 0.9; }
        80% { opacity: 0.55; }
        100% { transform: translateY(-62vh) translateX(var(--sway, 24px)) scale(1.1); opacity: 0; }
      }
      .dshn-salon-frame {
        position: absolute; z-index: 1; border-radius: 3px;
        border: 3px solid hsl(36 34% 34%);
        background: linear-gradient(160deg, hsl(30 18% 16%), hsl(28 14% 9%));
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45), inset 0 0 0 1px rgba(0, 0, 0, 0.6);
      }
      .dshn-salon-frame::after {
        content: ''; position: absolute; inset: 8%; border-radius: 2px;
        background: radial-gradient(60% 60% at 40% 30%, rgba(255, 220, 170, 0.1), transparent 70%);
      }
      .dshn-salon-frame.one { left: 20%; top: 12%; width: 92px; height: 120px; transform: rotate(-1.2deg); }
      .dshn-salon-frame.two { left: 33%; top: 19%; width: 62px; height: 82px; transform: rotate(1.6deg); }
      .dshn-salon-sconce {
        position: absolute; z-index: 2; width: 84px; height: 84px; border-radius: 50%;
        background: radial-gradient(circle, rgba(255, 196, 120, 0.34), rgba(255, 176, 96, 0.1) 45%, transparent 70%);
        filter: blur(6px);
      }
      .dshn-salon-sconce.left { left: 7%; top: 40%; }
      .dshn-salon-sconce.right { right: 7%; top: 40%; }
      .dshn-salon-floor {
        position: absolute; left: 0; right: 0; bottom: 0; height: 48%;
        transform: none;
        clip-path: polygon(20% 0, 80% 0, 116% 100%, -16% 100%);
        background:
          repeating-linear-gradient(90deg, rgba(0, 0, 0, 0.38) 0 2px, transparent 2px 78px),
          repeating-linear-gradient(0deg, rgba(190, 205, 255, 0.03) 0 46px, rgba(8, 10, 26, 0.16) 46px 92px),
          linear-gradient(180deg, #2f2c4f 0%, #242440 52%, #191a30 100%);
        box-shadow: inset 0 0 80px rgba(6, 8, 22, 0.6);
      }
      .dshn-salon-floor::after {
        content: ''; position: absolute; inset: 0;
        background: radial-gradient(34% 30% at 50% 18%, rgba(255, 196, 140, 0.16), transparent 70%);
      }
      .dshn-salon-rug {
        position: absolute; left: 50%; bottom: 9%; width: min(640px, 70%); height: 230px;
        transform: translateX(-50%) perspective(900px) rotateX(72deg);
        border-radius: 50%;
        background:
          repeating-radial-gradient(circle at 50% 50%, rgba(255, 210, 160, 0.028) 0 10px, transparent 10px 34px),
          radial-gradient(60% 60% at 50% 45%, hsl(16 30% 19%), hsl(14 26% 10%) 75%);
        box-shadow: inset 0 0 50px rgba(0, 0, 0, 0.5), 0 20px 50px rgba(0, 0, 0, 0.35);
      }
      .dshn-salon-floorpool {
        position: absolute; left: 50%; bottom: 8%; width: min(760px, 84%); height: 260px;
        transform: translateX(-50%) perspective(900px) rotateX(74deg);
        border-radius: 50%;
        background: radial-gradient(52% 52% at 50% 40%, rgba(255, 196, 128, 0.16), rgba(255, 170, 96, 0.05) 55%, transparent 74%);
        filter: blur(6px);
        z-index: 0;
      }
      .dshn-salon-table {
        position: absolute; left: 50%; bottom: 18%; width: min(560px, 62%); height: 156px;
        transform: translate(-50%, 0) rotateX(66deg) translateZ(-30px);
        border-radius: 50%;
        background:
          radial-gradient(70% 60% at 50% 34%, rgba(255, 224, 180, 0.16), transparent 60%),
          repeating-linear-gradient(90deg, rgba(0, 0, 0, 0.16) 0 3px, transparent 3px 42px),
          radial-gradient(60% 60% at 50% 40%, hsl(28 30% 24%), hsl(24 24% 13%) 78%);
        border: 1px solid rgba(255, 214, 160, 0.14);
        box-shadow: 0 34px 80px rgba(0, 0, 0, 0.5), inset 0 0 40px rgba(0, 0, 0, 0.4);
      }
      .dshn-salon-prop { position: absolute; z-index: 3; }
      .dshn-salon-prop.cup {
        left: calc(50% + 54px); bottom: 27%; width: 38px; height: 30px;
        border-radius: 6px 6px 14px 14px;
        background: linear-gradient(180deg, hsl(34 22% 38%), hsl(30 20% 24%));
        box-shadow: 0 6px 12px rgba(0, 0, 0, 0.4), inset 0 2px 3px rgba(255, 230, 190, 0.3);
      }
      .dshn-salon-prop.book {
        left: calc(50% - 96px); bottom: 26.5%; width: 66px; height: 12px; border-radius: 2px;
        background: linear-gradient(180deg, hsl(2 34% 32%), hsl(2 30% 22%));
        box-shadow: 0 8px 14px rgba(0, 0, 0, 0.45);
        transform: rotate(-4deg);
      }
      .dshn-salon-prop.candle {
        left: calc(50% - 12px); bottom: 27.5%; width: 10px; height: 34px; border-radius: 3px;
        background: linear-gradient(180deg, hsl(40 40% 74%), hsl(36 30% 54%));
        box-shadow: 0 0 26px 8px rgba(255, 190, 110, 0.22);
      }
      .dshn-salon-prop.candle::after {
        content: ''; position: absolute; left: 50%; top: -11px; width: 8px; height: 12px;
        transform: translateX(-50%); border-radius: 50% 50% 40% 40%;
        background: radial-gradient(circle at 50% 70%, #fff3c8, #ffb15e 60%, transparent 78%);
        filter: blur(0.4px);
      }
      .dshn-salon-door {
        position: absolute; left: 8%; bottom: 19%; width: 104px; height: 184px;
        transform: rotateY(18deg) translateZ(-150px);
        border-radius: 40px 40px 2px 2px;
        border: 2px solid rgba(190, 205, 255, 0.16);
        background:
          linear-gradient(180deg, #2a2a4c, #171a30),
          radial-gradient(70% 50% at 50% 22%, rgba(255, 196, 140, 0.18), transparent 72%);
        box-shadow: inset 0 0 50px rgba(0, 0, 0, 0.55), 0 0 40px rgba(125, 168, 250, 0.08);
      }
      .dshn-salon-door::after {
        content: ''; position: absolute; left: 50%; bottom: -26px; width: 260px; height: 90px;
        transform: translateX(-50%) perspective(500px) rotateX(64deg);
        background: radial-gradient(50% 50% at 50% 50%, rgba(255, 196, 126, 0.16), transparent 72%);
        filter: blur(4px);
      }
      .dshn-salon-lamp {
        position: absolute; left: 50%; top: 0; z-index: 3; width: 2px; height: 140px;
        transform: translateX(-50%);
        background: linear-gradient(180deg, rgba(255, 214, 160, 0.08), rgba(255, 214, 160, 0.42));
      }
      .dshn-salon-lamp::after {
        content: ''; position: absolute; left: 50%; bottom: -14px; width: 66px; height: 22px;
        transform: translateX(-50%);
        border-radius: 8px 8px 26px 26px;
        background: linear-gradient(180deg, hsl(32 24% 30%), hsl(28 20% 16%));
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.5), 0 0 30px rgba(255, 190, 120, 0.25);
      }
      .dshn-salon-cone {
        position: absolute; left: 50%; top: 128px; z-index: 2; width: 880px; height: 560px;
        transform: translateX(-50%);
        background: linear-gradient(180deg, rgba(255, 198, 128, 0.17), rgba(255, 198, 128, 0.04) 55%, transparent 78%);
        clip-path: polygon(46.5% 0, 53.5% 0, 100% 100%, 0 100%);
        filter: blur(8px); pointer-events: none;
      }
      .dshn-salon-vignette {
        position: absolute; inset: 0; z-index: 0; pointer-events: none;
        background: radial-gradient(120% 90% at 50% 44%, transparent 52%, rgba(0, 0, 0, 0.42) 88%, rgba(0, 0, 0, 0.6));
      }

      /* ---- figures: people, not list rows ---- */
      .dshn-figure {
        position: absolute; left: 50%; bottom: 28%;
        transform: translateX(calc(-50% + var(--x, 0px))) translateZ(var(--z, 0px)) scale(var(--s, 1));
        transition: transform 520ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 420ms ease, filter 300ms ease;
        display: flex; flex-direction: column; align-items: center; gap: 8px;
        animation: dshn-figure-in 680ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
      }
      @keyframes dshn-figure-in {
        from { opacity: 0; transform: translateX(calc(-50% + var(--door-x, -420px))) translateZ(-260px) scale(0.82); }
        to   { opacity: 1; transform: translateX(calc(-50% + var(--x, 0px))) translateZ(var(--z, 0px)) scale(var(--s, 1)); }
      }
      .dshn-figure.leaving { opacity: 0; filter: blur(2px); transform: translateX(calc(-50% + var(--door-x, -420px))) translateZ(-240px) scale(0.8); pointer-events: none; }
      .dshn-figure.host { bottom: 52%; z-index: 1; }
      .dshn-figure.self { bottom: 3%; z-index: 6; }
      .dshn-figure-body {
        position: relative; display: flex; align-items: flex-start; justify-content: center;
        width: calc(138px * var(--s, 1)); height: calc(172px * var(--s, 1));
      }
      .dshn-figure-shadow {
        position: absolute; left: 50%; bottom: -10px; width: 164px; height: 30px;
        transform: translateX(-50%); border-radius: 50%;
        background: radial-gradient(50% 50% at 50% 50%, rgba(0, 0, 0, 0.62), transparent 72%);
        filter: blur(7px);
      }
      .dshn-figure-shoulders {
        position: absolute; bottom: 0; left: 50%; transform: translateX(-50%);
        width: 122px; height: 74px; border-radius: 54px 54px 10px 10px;
        background: linear-gradient(180deg, hsl(var(--hue, 220) 26% 26%), hsl(var(--hue, 220) 22% 15%));
        box-shadow: inset 0 10px 24px rgba(0, 0, 0, 0.35), 0 16px 32px rgba(0, 0, 0, 0.4);
      }
      .dshn-figure-portrait {
        position: relative; z-index: 1; width: 116px; height: 148px; margin-top: 2px;
        border-radius: 58px 58px 12px 12px; overflow: hidden;
        background: hsl(var(--hue, 220) 22% 18%);
        box-shadow: 0 10px 26px rgba(0, 0, 0, 0.45), inset 0 0 0 1px rgba(255, 220, 178, 0.08);
      }
      .dshn-figure-portrait img {
        width: 100%; height: 100%; object-fit: cover; display: block;
        filter: brightness(0.94) saturate(0.92) contrast(1.03);
      }
      .dshn-figure-portrait::after {
        content: ''; position: absolute; inset: 0; pointer-events: none;
        background: linear-gradient(180deg, rgba(255, 214, 170, 0.1), transparent 26%, transparent 68%, rgba(0, 0, 0, 0.33));
        box-shadow: inset 0 -18px 26px rgba(0, 0, 0, 0.35);
      }
      .dshn-figure-head {
        position: relative; z-index: 1; display: flex; align-items: center; justify-content: center;
        width: 72px; height: 72px; border-radius: 50%; margin-top: 30px;
        background: hsl(var(--hue, 220) 34% 30%); color: #fff; font-size: 17px; font-weight: 620;
        border: 1px solid color-mix(in srgb, #fff 16%, transparent);
        box-shadow: inset 0 -10px 18px rgba(0, 0, 0, 0.28), 0 8px 22px rgba(0, 0, 0, 0.3);
        overflow: hidden;
      }
      .dshn-figure-head img { width: 100%; height: 100%; object-fit: cover; }
      .dshn-figure.host .dshn-figure-head { background: linear-gradient(180deg, var(--dsw-alias-brand-primary), color-mix(in srgb, var(--dsw-alias-brand-primary) 70%, #000)); color: var(--dsw-alias-bg-base); }
      .dshn-figure.self .dshn-figure-head { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
      .dshn-figure.talking .dshn-figure-portrait,
      .dshn-figure.talking .dshn-figure-head {
        box-shadow: 0 0 0 2px rgba(255, 214, 160, 0.55), 0 0 34px rgba(255, 186, 112, 0.4), 0 10px 26px rgba(0, 0, 0, 0.4);
        filter: brightness(1.06);
      }
      .dshn-figure-name {
        max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        padding: 3px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 600;
        background: rgba(255, 248, 238, 0.92);
        color: #3a3056; border: 1px solid rgba(42, 36, 64, 0.5);
        box-shadow: 0 4px 12px rgba(10, 14, 32, 0.35);
        backdrop-filter: blur(6px);
      }
      .dshn-figure.talking .dshn-figure-name { color: #1f1a38; border-color: #7da8fa; box-shadow: 0 0 18px rgba(125, 168, 250, 0.5); }
      .dshn-figure-bubble {
        position: absolute; bottom: calc(100% + 8px); left: 50%; transform: translateX(-50%) rotate(-0.6deg);
        width: max-content; max-width: 292px; padding: 10px 14px 11px; border-radius: 16px;
        background: #fff8ee;
        border: 2px solid #2a2440;
        box-shadow: 0 14px 34px rgba(8, 10, 26, 0.45), 4px 4px 0 rgba(42, 36, 64, 0.18);
        font-size: 13px; line-height: 1.6; color: #2a2440;
        white-space: pre-wrap; overflow-wrap: anywhere; animation: dshn-bubble-in 260ms ease both;
      }
      .dshn-figure-bubble::after {
        content: ''; position: absolute; left: 50%; bottom: -9px; width: 14px; height: 14px;
        transform: translateX(-50%) rotate(45deg);
        background: #fff8ee; border-right: 2px solid #2a2440; border-bottom: 2px solid #2a2440;
        border-radius: 0 0 4px 0;
      }
      .dshn-figure-bubble.self { background: #eaf3ff; }
      .dshn-figure-bubble.self::after { background: #eaf3ff; }
      @keyframes dshn-bubble-in { from { opacity: 0; transform: translateX(-50%) translateY(8px) scale(0.94); } to { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); } }

      .dshn-salon-status {
        position: absolute; left: 22px; bottom: 84px; z-index: 5;
        max-width: 46%; font-size: 12px; color: #cbd6ff;
        text-shadow: 0 1px 10px rgba(4, 6, 18, 0.7);
      }
      .dshn-salon-compose {
        position: relative; z-index: 7; display: flex; align-items: center; gap: 10px;
        margin: 0 auto 22px; padding: 10px 12px; width: min(760px, calc(100% - 44px));
        border-radius: 18px; border: 1px solid rgba(190, 205, 255, 0.24);
        background: linear-gradient(180deg, rgba(36, 44, 78, 0.72), rgba(22, 27, 50, 0.82));
        backdrop-filter: blur(16px);
        box-shadow: 0 18px 50px rgba(4, 6, 18, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.04) inset,
          0 0 40px rgba(125, 168, 250, 0.12);
      }
      .dshn-salon-mic {
        flex: none; display: inline-flex; align-items: center; justify-content: center;
        width: 40px; height: 40px; border-radius: 50%; cursor: pointer; font-size: 15px;
        border: 1.5px solid rgba(255, 157, 187, 0.55); background: rgba(255, 248, 238, 0.95);
        color: #b3426a;
      }
      .dshn-salon-mic.on { background: #ff9dbb; border-color: #fff; color: #fff; animation: dshn-mic-pulse 1.6s ease infinite; }
      @keyframes dshn-mic-pulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(255, 157, 187, 0.55); } 50% { box-shadow: 0 0 0 10px transparent; } }
      .dshn-salon-input {
        flex: 1; min-width: 0; height: 40px; padding: 0 14px; border-radius: 12px;
        border: 1px solid rgba(190, 205, 255, 0.22); background: rgba(12, 16, 34, 0.6);
        color: #eef2ff; font-size: 13.5px; outline: none;
      }
      .dshn-salon-input::placeholder { color: rgba(203, 214, 255, 0.5); }
      .dshn-salon-input:focus { border-color: #7da8fa; box-shadow: 0 0 0 3px rgba(125, 168, 250, 0.18); }
      .dshn-salon-sheet {
        position: absolute; top: 58px; right: 18px; width: 320px; padding: 14px; z-index: 8;
        border-radius: 14px; border: 1px solid var(--dsw-alias-border-l1);
        background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 94%, transparent);
        box-shadow: 0 18px 50px rgba(0, 0, 0, 0.34); backdrop-filter: blur(14px);
      }
      .dshn-salon-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 7px 0; }
      .dshn-salon-row-label { font-size: 13px; color: var(--dsw-alias-label-primary); }
      .dshn-salon-row-hint { margin-top: 2px; font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
      .dshn-salon-seg { display: inline-flex; gap: 2px; padding: 2px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); }
      .dshn-salon-seg button {
        border: 0; background: transparent; padding: 4px 10px; border-radius: 6px; cursor: pointer;
        font-size: 12px; color: var(--dsw-alias-label-secondary);
      }
      .dshn-salon-seg button.on { background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2); }
      .dshn-salon-send {
        flex: none; height: 40px; padding: 0 18px; border-radius: 12px; cursor: pointer;
        border: 1px solid rgba(255, 255, 255, 0.35);
        background: linear-gradient(135deg, #5b96f7, #7da8fa 60%, #ff9dbb);
        color: #fff; font-size: 13px; font-weight: 700;
        box-shadow: 0 6px 18px rgba(91, 150, 247, 0.35);
      }
      .dshn-salon-send:disabled { opacity: 0.38; cursor: default; box-shadow: none; }
      .dshn-salon-sheet select { margin: 4px 0 6px; width: 100%; }
      .dshn-salon-empty {
        position: absolute; left: 50%; top: 33%; transform: translateX(-50%); z-index: 2;
        padding: 8px 16px; border-radius: 999px;
        background: rgba(12, 16, 34, 0.6);
        border: 1px solid rgba(190, 205, 255, 0.18);
        box-shadow: 0 8px 24px rgba(4, 6, 18, 0.4), 0 0 24px rgba(125, 168, 250, 0.1);
        font-size: 13px; color: #cbd6ff; opacity: 0.9; text-align: center;
      }
    `

    /** The salon's own stylesheet, mounted once per room. */
    function NotesSalonStyle() {
      return h('style', { 'data-dsh-notes-salon': '' }, SALON_STYLES)
    }

    function salonName(entry, lang) {
      if (entry === null || entry === undefined) return ''
      const zh = String(entry.name ?? '').trim()
      const en = String(entry.nameEn ?? '').trim()
      return lang === 'zh' ? zh || en : en || zh
    }

    function salonInitials(name) {
      const text = String(name ?? '').trim()
      if (text === '') return '·'
      if (/^[A-Za-z]/.test(text)) {
        const words = text.split(/\s+/).filter(Boolean)
        return (words.length > 1 ? words[0][0] + words[1][0] : words[0][0]).toUpperCase()
      }
      return text.slice(0, 1)
    }

    function salonHue(id) {
      const text = String(id ?? '')
      let sum = 7
      for (let i = 0; i < text.length; i += 1) sum = (sum * 31 + text.charCodeAt(i)) % 360
      return sum
    }

    /**
     * Where a guest stands: an arc in front of the table, facing the author.
     *
     * Pure arithmetic, so the room has depth without a rendering library — x moves them sideways,
     * z is how far back they sit, and the scale shrinks with distance. The door is off to the left,
     * which is where the entrance animation starts and where a dismissal walks them back to.
     */
    function salonSeat(index, total) {
      const span = 44
      const angle = total <= 1 ? 0 : -span + (2 * span * index) / (total - 1)
      const rad = (angle * Math.PI) / 180
      const radius = total <= 2 ? 190 : 280
      const x = Math.round(Math.sin(rad) * radius)
      const z = Math.round(-Math.cos(rad) * 120 - 30)
      const s = Math.round((0.9 + 0.1 * Math.cos(rad)) * 1000) / 1000
      return { x, z, s }
    }

    /**
     * The salon itself.
     *
     * `onRemark(name, text)` writes a guest's line into the note, `onAuthor(text)` writes what the
     * author said. Both are no-ops when the room is set to not write (`salon.writeNote`), which keeps
     * a session where the author only wants to talk from spilling into the page.
     */
    function Salon({ draft, onRemark, onAuthor, onClose }) {
      const t0 = dict()
      const lang = detectLanguage() === 'zh' ? 'zh' : 'en'
      const [people, setPeople] = useState([])
      const [room, setRoom] = useState({ enabled: true, mode: 'auto', personaId: '', maxGuests: 3, tts: true, writeNote: true })
      const [seated, setSeated] = useState([])
      const [lines, setLines] = useState([])
      const [busy, setBusy] = useState('')
      const [heard, setHeard] = useState('')
      const [listening, setListening] = useState(false)
      const [transcribing, setTranscribing] = useState(false)
      const [speaking, setSpeaking] = useState('')
      const [notice, setNotice] = useState('')
      const [input, setInput] = useState('')
      const [sheet, setSheet] = useState(false)
      const [leaving, setLeaving] = useState([])
      const generation = useRef(0)
      const roomRef = useRef([])
      const planRef = useRef(null)
      const memory = useRef({})
      const micRef = useRef({ stream: null, ctx: null, analyser: null, recorder: null, chunks: [], startedAt: 0, lastLoudAt: 0, timer: 0, abort: null, stopped: false, committing: false, pending: '' })
      const listRef = useRef(null)
      const noticeTimer = useRef(0)

      useEffect(() => {
        let cancelled = false
        get('/salon/state')
          .then((data) => {
            if (cancelled) return
            if (Array.isArray(data?.personas)) setPeople(data.personas)
            if (data?.settings !== null && data?.settings !== undefined) setRoom((current) => ({ ...current, ...data.settings }))
          })
          .catch(() => {
            /* the room still opens; the host simply has no catalogue */
          })
        return () => {
          cancelled = true
          generation.current += 1
          stopMic()
          if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [])

      useEffect(() => {
        const area = listRef.current
        if (area === null || area === undefined) return
        area.scrollTop = area.scrollHeight
      }, [lines.length])

      const say = (text) => {
        setNotice(String(text ?? ''))
        if (noticeTimer.current !== 0) clearTimeout(noticeTimer.current)
        noticeTimer.current = setTimeout(() => {
          noticeTimer.current = 0
          setNotice('')
        }, 4200)
      }

      const push = (who, name, text) => {
        setLines((current) => [...current, { key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, who, name, text }])
      }

      const patchRoom = async (patch) => {
        const next = { ...room, ...patch }
        setRoom(next)
        try {
          await post('/settings', { settings: { salon: patch } })
        } catch {
          say(t0.settingsSaveFailed)
        }
      }

      /** Read a line out loud, if the author left the room's voice on. */
      const speak = (id, text) => {
        if (room.tts === false) return Promise.resolve()
        if (typeof window === 'undefined' || !('speechSynthesis' in window)) return Promise.resolve()
        const synth = window.speechSynthesis
        synth.cancel()
        const utterance = new SpeechSynthesisUtterance(String(text ?? ''))
        utterance.lang = SALON_SPEECH[lang] ?? 'zh-CN'
        const voice = typeof synth.getVoices === 'function' ? synth.getVoices().find((entry) => String(entry.lang ?? '').toLowerCase().startsWith(lang)) : undefined
        if (voice !== undefined) utterance.voice = voice
        utterance.rate = 1.02
        setSpeaking(id)
        return new Promise((resolve) => {
          const done = () => {
            setSpeaking('')
            resolve()
          }
          utterance.onend = done
          utterance.onerror = done
          synth.speak(utterance)
        })
      }

      const stopMic = () => {
        const held = micRef.current
        held.stopped = true
        generation.current += 1
        if (held.timer !== 0) clearInterval(held.timer)
        held.timer = 0
        if (held.abort !== null) held.abort.abort()
        held.abort = null
        try {
          if (held.recorder !== null && held.recorder.state !== 'inactive') held.recorder.stop()
        } catch {
          /* already gone */
        }
        held.recorder = null
        if (held.stream !== null) held.stream.getTracks().forEach((track) => track.stop())
        held.stream = null
        if (held.ctx !== null) Promise.resolve(held.ctx.close?.()).catch(() => {})
        held.ctx = null
        held.pending = ''
        setListening(false)
      }

      const startSegment = () => {
        const held = micRef.current
        if (held.stream === null) return
        try {
          const options = typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? { mimeType: 'audio/webm;codecs=opus' } : undefined
          const recorder = new MediaRecorder(held.stream, options)
          held.chunks = []
          held.startedAt = Date.now()
          recorder.ondataavailable = (event) => {
            if (event.data.size > 0) held.chunks.push(event.data)
          }
          recorder.onstop = () => {
            const chunks = held.chunks
            held.chunks = []
            held.recorder = null
            if (held.stopped === false) void commitSegment(chunks, recorder.mimeType)
          }
          recorder.start()
          held.recorder = recorder
        } catch {
          /* keep listening; the next loud moment tries again */
        }
      }

      const stopSegment = () => {
        const held = micRef.current
        try {
          if (held.recorder !== null) held.recorder.stop()
        } catch {
          held.recorder = null
        }
      }

      const commitSegment = async (chunks, mimeType) => {
        const held = micRef.current
        if (chunks.length === 0) return
        if (Date.now() - held.startedAt < 400) return
        held.committing = true
        setTranscribing(true)
        try {
          const blob = new Blob(chunks, { type: mimeType || 'audio/webm' })
          const bytes = new Uint8Array(await blob.arrayBuffer())
          const audio = await decodeMono(bytes)
          const wav = encodeWave(audio.samples, audio.sampleRate)
          const context = `${String(draft ?? '')}\n${lines.filter((line) => line.who === 'author').map((line) => line.text).join('\n')}`
          const language = detectTextLanguage(context) === 'en' ? 'en' : 'zh'
          const controller = typeof AbortController === 'undefined' ? null : new AbortController()
          held.abort = controller
          const guard = controller === null ? 0 : setTimeout(() => controller.abort(), 25000)
          let result = null
          try {
            result = await post('/speech/transcribe', { audioBase64: bytesToBase64(wav), language }, controller?.signal)
          } finally {
            if (guard !== 0) clearTimeout(guard)
            held.abort = null
          }
          const text = String(result?.text ?? '').trim()
          if (text !== '') {
            setHeard(text)
            held.pending = text
          }
        } catch (error) {
          if (String(error?.name ?? '') !== 'AbortError') say(t0.voiceFailed)
        } finally {
          held.committing = false
          setTranscribing(false)
        }
      }

      const toggleMic = async () => {
        if (listening) {
          stopMic()
          return
        }
        if (room.enabled === false) {
          say(t0.salonOff)
          return
        }
        const devices = typeof navigator === 'undefined' ? null : navigator.mediaDevices
        if (devices === null || devices === undefined || typeof devices.getUserMedia !== 'function') {
          say(t0.salonMicDenied)
          return
        }
        try {
          await post('/speech/prepare', {})
        } catch {
          say(t0.salonMicDenied)
          return
        }
        let stream = null
        try {
          stream = await devices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
        } catch {
          say(t0.salonMicDenied)
          return
        }
        const Ctor = typeof AudioContext === 'undefined' ? globalThis.webkitAudioContext : AudioContext
        if (Ctor === undefined) {
          stream.getTracks().forEach((track) => track.stop())
          say(t0.salonMicDenied)
          return
        }
        const held = micRef.current
        const ctx = new Ctor()
        const source = ctx.createMediaStreamSource(stream)
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 1024
        source.connect(analyser)
        held.stream = stream
        held.ctx = ctx
        held.analyser = analyser
        held.stopped = false
        held.committing = false
        held.pending = ''
        held.lastLoudAt = Date.now()
        setNotice('')
        setListening(true)
        const buffer = new Float32Array(analyser.fftSize)
        held.timer = setInterval(() => {
          if (micRef.current !== held) return
          analyser.getFloatTimeDomainData(buffer)
          let sum = 0
          for (let i = 0; i < buffer.length; i += 1) sum += buffer[i] * buffer[i]
          const level = Math.sqrt(sum / buffer.length)
          const now = Date.now()
          if (level > 0.015) {
            held.lastLoudAt = now
            if (held.recorder === null && held.committing === false) startSegment()
            return
          }
          if (held.recorder !== null && now - held.startedAt > 20000) {
            stopSegment()
            return
          }
          if (held.recorder !== null && now - held.lastLoudAt > 800) {
            stopSegment()
            return
          }
          // The gate: a segment that ended two seconds ago, and the author has not spoken since.
          if (held.recorder === null && held.committing === false && held.pending !== '' && now - held.lastLoudAt >= SALON_HEAR_MS) {
            const text = held.pending
            held.pending = ''
            void sayLine(text)
          }
        }, 100)
      }

      /** Write one author line into the room (and the note), then let the room answer. */
      const sayLine = async (text) => {
        const value = String(text ?? '').trim()
        if (value === '') return
        setInput('')
        push('author', t0.salonYou, value)
        if (room.writeNote !== false) onAuthor?.(value)
        await askRoom(value)
      }

      /** Ask the host what to do with this turn. Silence is a valid answer. */
      const askRoom = async (text) => {
        if (room.enabled === false) return
        if (String(busy) !== '') return
        generation.current += 1
        const mine = generation.current
        setBusy('host')
        const author = lines
          .filter((line) => line.who === 'author')
          .map((line) => line.text)
          .concat([text])
          .join('\n')
        const excerpt = `${String(draft ?? '')}\n\n${author}`.slice(-1500)
        let plan = null
        try {
          plan = await post('/salon/plan', {
            excerpt,
            focus: String(text).slice(-600),
            maxGuests: room.maxGuests ?? 3,
            seated: roomRef.current,
            current: planRef.current,
          })
        } catch (error) {
          plan = null
          say(String(error?.message ?? '').slice(0, 120))
        } finally {
          if (generation.current === mine) setBusy('')
        }
        if (generation.current !== mine) return
        if (plan === null || plan === undefined || plan.keep === true) return
        planRef.current = plan
        await execute(plan, text, excerpt)
      }

      /** Carry out the plan: who is in the room, who speaks, what they say. */
      const execute = async (plan, spoken, excerpt) => {
        const mine = generation.current
        const next = new Set(roomRef.current)
        for (const id of Array.isArray(plan.seat) ? plan.seat : []) next.add(String(id))
        for (const id of Array.isArray(plan.dismiss) ? plan.dismiss : []) next.delete(String(id))
        const created = plan.create?.persona ?? plan.created ?? null
        if (created !== null && created !== undefined && created.id !== undefined) next.add(String(created.id))
        const ids = [...next].slice(0, SALON_ROOM_MAX)
        // Anyone who is no longer seated walks back to the door before they vanish.
        const removed = roomRef.current.filter((id) => !ids.includes(String(id))).map(String)
        if (removed.length > 0) {
          setLeaving((current) => [...new Set([...current, ...removed])])
          setTimeout(() => setLeaving((current) => current.filter((id) => !removed.includes(String(id)))), 700)
        }
        roomRef.current = ids
        setSeated(ids)
        if (created !== null && created !== undefined && created.id !== undefined) {
          setPeople((current) => (current.some((entry) => entry.id === created.id) ? current : [...current, created]))
        }
        const hostLine = String(plan.say ?? '').trim()
        if (hostLine !== '') {
          push('host', t0.convenorName, hostLine)
          if (room.writeNote !== false) onRemark?.(t0.convenorName, hostLine)
          await speak('host', hostLine)
        }
        const speakers = Array.isArray(plan.speak) ? plan.speak : []
        const round = plan.mode === 'discuss' && plan.timing === 'now'
        const limit = round ? Math.min(3, speakers.length) : 1
        const directives = plan.directives ?? {}
        const history = []
        for (const guest of speakers.slice(0, limit)) {
          if (generation.current !== mine) return
          const persona = people.find((entry) => entry.id === guest.id) ?? (created?.id === guest.id ? created : null)
          const name = salonName(persona ?? guest, lang)
          const held = memory.current[guest.id] ?? { said: [], ignored: [], skips: 0 }
          memory.current[guest.id] = held
          setBusy(String(guest.id))
          let answer = null
          try {
            answer = await post('/salon/remark', {
              personaId: guest.id,
              excerpt,
              focus: String(spoken ?? '').slice(-600),
              recent: held.said,
              ignored: held.ignored,
              skips: held.skips,
              quietMs: SALON_HEAR_MS,
              directive: String(guest.directive ?? directives[guest.id] ?? ''),
              discussion: history,
            })
          } catch (error) {
            answer = null
            say(String(error?.message ?? 'remark failed').slice(0, 120))
          }
          if (generation.current !== mine) return
          setBusy('')
          const text = String(answer?.text ?? '').trim()
          if (text === '') {
            held.skips += 1
            continue
          }
          held.said = [...held.said, text].slice(-3)
          held.skips = 0
          history.push({ name, text })
          push(String(guest.id), name, text)
          if (room.writeNote !== false) onRemark?.(name, text)
          await speak(String(guest.id), text)
        }
      }

      const toggleRow = (label, hint, on, onClick) => {
        return h(
          'div',
          { className: 'dshn-salon-row' },
          h('div', null, h('div', { className: 'dshn-salon-row-label' }, label), hint === '' ? null : h('div', { className: 'dshn-salon-row-hint' }, hint)),
          h(
            'button',
            { type: 'button', className: 'dshn-switch', 'data-on': on === true ? 'true' : 'false', 'aria-pressed': on === true, onClick },
            h('span', { className: 'dshn-switch-track' }, h('span', { className: 'dshn-switch-knob' })),
          ),
        )
      }

      const sheetBody = () => {
        const manual = room.mode === 'manual'
        return h(
          'div',
          { className: 'dshn-salon-sheet', onMouseDown: (event) => event.stopPropagation() },
          toggleRow(t0.salonEnable, '', room.enabled !== false, () => void patchRoom({ enabled: room.enabled === false })),
          h(
            'div',
            { className: 'dshn-salon-row' },
            h('div', null, h('div', { className: 'dshn-salon-row-label' }, t0.salonMode), h('div', { className: 'dshn-salon-row-hint' }, manual ? t0.salonManualHint : t0.salonAutoHint)),
            h(
              'div',
              { className: 'dshn-salon-seg' },
              h('button', { type: 'button', className: manual ? '' : 'on', onClick: () => void patchRoom({ mode: 'auto' }) }, t0.salonAuto),
              h('button', { type: 'button', className: manual ? 'on' : '', onClick: () => void patchRoom({ mode: 'manual' }) }, t0.salonManual),
            ),
          ),
          manual
            ? h(
                'select',
                {
                  className: 'dshn-salon-input',
                  value: room.personaId ?? '',
                  onChange: (event) => void patchRoom({ personaId: event.target.value }),
                },
                h('option', { value: '' }, t0.salonNone),
                people.map((entry) => h('option', { key: entry.id, value: entry.id }, salonName(entry, lang))),
              )
            : null,
          toggleRow(t0.salonTts, '', room.tts !== false, () => void patchRoom({ tts: room.tts === false })),
          toggleRow(t0.salonWrite, '', room.writeNote !== false, () => void patchRoom({ writeNote: room.writeNote === false })),
        )
      }

      const rooms = seated.map((id) => people.find((entry) => entry.id === id)).filter((entry) => entry !== undefined)
      const leavingRooms = leaving
        .filter((id) => !seated.includes(String(id)))
        .map((id) => people.find((entry) => entry.id === id))
        .filter((entry) => entry !== undefined)

      // A bubble hangs over whoever said the last line — nobody carries a transcript around the room.
      const lastBubble = (who) => {
        for (let index = lines.length - 1; index >= Math.max(0, lines.length - 4); index -= 1) {
          if (lines[index].who === who) return lines[index]
        }
        return null
      }

      const figureOf = ({ key, who, name, hue, host, self, x, z, s, talking, walking, portrait }) => {
        const bubble = lastBubble(who)
        const classes = ['dshn-salon-person', 'dshn-figure']
        if (host === true) classes.push('host')
        if (self === true) classes.push('self')
        if (talking === true) classes.push('talking')
        if (walking === true) classes.push('leaving')
        const bust =
          typeof portrait === 'string' && portrait !== ''
            ? h('div', { className: 'dshn-figure-portrait' }, h('img', { src: imageUrl(portrait), alt: name }))
            : h('div', { className: 'dshn-figure-head' }, salonInitials(name))
        return h(
          'div',
          {
            key,
            className: classes.join(' '),
            style: { '--x': `${x}px`, '--z': `${z}px`, '--s': s, '--hue': hue ?? 220, '--door-x': '-460px' },
          },
          bubble === null ? null : h('div', { className: self === true ? 'dshn-figure-bubble self' : 'dshn-figure-bubble' }, bubble.text),
          h(
            'div',
            { className: 'dshn-figure-body' },
            h('div', { className: 'dshn-figure-shadow' }),
            h('div', { className: 'dshn-figure-shoulders' }),
            bust,
          ),
          h('div', { className: 'dshn-figure-name' }, name),
        )
      }
      const status =
        busy !== ''
          ? t0.salonBusy
          : transcribing
            ? t0.salonTranscribing
            : notice !== ''
              ? notice
              : listening
                ? t0.salonListening
                : heard !== ''
                  ? `${t0.salonHeard}${heard}`
                  : t0.salonHint

      return h(
        'div',
        {
          className: 'dshn-salon-mask',
          onMouseDown: (event) => {
            if (event.target === event.currentTarget) onClose?.()
          },
        },
        h(
          'div',
          { className: 'dshn-salon', role: 'dialog', 'aria-label': t0.salonTitle },
          h(NotesSalonStyle),
          h(
            'header',
            { className: 'dshn-salon-head' },
            h('div', null, h('div', { className: 'dshn-salon-title' }, t0.salonTitle), h('div', { className: 'dshn-salon-sub' }, t0.salonSubtitle)),
            h(
              'div',
              { className: 'dshn-salon-head-actions' },
              h('button', { type: 'button', className: 'dshn-salon-icon', title: t0.salonSettings, onClick: () => setSheet((value) => value === false) }, '⚙'),
              h(
                'button',
                {
                  type: 'button',
                  className: 'dshn-salon-icon',
                  title: t0.salonClose,
                  onClick: () => {
                    stopMic()
                    onClose?.()
                  },
                },
                '×',
              ),
            ),
          ),
          sheet ? sheetBody() : null,
          h(
            'div',
            { className: 'dshn-salon-scene' },
            h('div', { className: 'dshn-salon-vignette' }),
            h('div', { className: 'dshn-salon-backwall' }),
            h('div', { className: 'dshn-salon-window' }),
            h('div', { className: 'dshn-salon-curtain' }),
            h(
              'div',
              { className: 'dshn-salon-motes' },
              Array.from({ length: 14 }, (_, index) =>
                h('span', {
                  key: `mote-${index}`,
                  style: {
                    left: `${8 + ((index * 37) % 84)}%`,
                    '--dur': `${11 + (index % 5) * 3}s`,
                    '--delay': `${-(index * 1.7).toFixed(1)}s`,
                    '--sway': `${(index % 2 === 0 ? 1 : -1) * (12 + (index % 7) * 5)}px`,
                    width: `${2 + (index % 3)}px`,
                    height: `${2 + (index % 3)}px`,
                  },
                }),
              ),
            ),
            h('div', { className: 'dshn-salon-frame one' }),
            h('div', { className: 'dshn-salon-frame two' }),
            h('div', { className: 'dshn-salon-sconce left' }),
            h('div', { className: 'dshn-salon-sconce right' }),
            h('div', { className: 'dshn-salon-door' }),
            h('div', { className: 'dshn-salon-floor' }),
            h('div', { className: 'dshn-salon-rug' }),
            h('div', { className: 'dshn-salon-floorpool' }),
            h('div', { className: 'dshn-salon-cone' }),
            h('div', { className: 'dshn-salon-lamp' }),
            h('div', { className: 'dshn-salon-table' }),
            h('div', { className: 'dshn-salon-prop book' }),
            h('div', { className: 'dshn-salon-prop cup' }),
            h('div', { className: 'dshn-salon-prop candle' }),
            figureOf({
              key: 'host',
              who: 'host',
              name: t0.convenorName,
              host: true,
              x: 0,
              z: -300,
              s: 0.88,
              talking: busy === 'host' || speaking === 'host',
            }),
            rooms.map((entry, index) => {
              const seat = salonSeat(index, rooms.length)
              return figureOf({
                key: entry.id,
                who: entry.id,
                name: salonName(entry, lang),
                hue: salonHue(entry.id),
                portrait: entry.portrait,
                x: seat.x,
                z: seat.z,
                s: seat.s,
                talking: busy === entry.id || speaking === entry.id,
              })
            }),
            leavingRooms.map((entry) =>
              figureOf({
                key: `leaving-${entry.id}`,
                who: entry.id,
                name: salonName(entry, lang),
                hue: salonHue(entry.id),
                x: -460,
                z: -120,
                s: 0.9,
                walking: true,
              }),
            ),
            figureOf({ key: 'self', who: 'author', name: t0.salonYou, self: true, x: 0, z: 120, s: 0.94 }),
            rooms.length === 0
              ? h('div', { className: 'dshn-salon-empty' }, t0.salonEmpty)
              : null,
          ),
          h('div', { className: 'dshn-salon-status' }, status),
          h(
            'div',
            { className: 'dshn-salon-compose' },
            h(
              'button',
              {
                type: 'button',
                className: listening ? 'dshn-salon-mic on' : 'dshn-salon-mic',
                title: listening ? t0.salonMicOff : t0.salonMicOn,
                onClick: () => void toggleMic(),
              },
              '◉',
            ),
            h('input', {
              className: 'dshn-salon-input',
              value: input,
              placeholder: t0.salonInput,
              onChange: (event) => setInput(event.target.value),
              onKeyDown: (event) => {
                if (event.key === 'Enter' && event.shiftKey === false) {
                  event.preventDefault()
                  void sayLine(input)
                }
              },
            }),
            h('button', { type: 'button', className: 'dshn-salon-send', disabled: input.trim() === '', onClick: () => void sayLine(input) }, t0.salonSend),
          ),
        ),
      )
    }
