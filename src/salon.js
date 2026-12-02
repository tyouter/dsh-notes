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
        --cafe-wall: #e7d9bf;
        --cafe-wall2: #c8b194;
        --cafe-wood: #6b452c;
        --cafe-wood2: #33200f;
        --cafe-gold: #c9a227;
        --cafe-wine: #5c2231;
        position: relative; display: flex; flex-direction: column; width: 100%; height: 100%;
        padding-top: 42px;
        overflow: hidden; background:
          radial-gradient(70% 50% at 50% 96%, rgba(255, 176, 104, 0.16), transparent 66%),
          linear-gradient(180deg, #241a24 0%, #2c2028 48%, #1c161c 100%);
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
        position: absolute; left: 0; right: 0; top: 0; bottom: 0;
        background:
          radial-gradient(46% 40% at 50% 2%, rgba(255, 208, 152, 0.22), transparent 66%),
          radial-gradient(34% 28% at 10% 26%, rgba(255, 190, 130, 0.1), transparent 70%),
          linear-gradient(180deg, #f2e6cf 0%, #e5d5b8 50%, #cfb795 78%, #b99d78 100%);
        box-shadow: inset 0 0 180px rgba(48, 26, 10, 0.5);
      }
      /* wainscot: the café's wood panelling, with a brass rail along the top */
      .dshn-salon-backwall::after {
        content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 33%;
        background:
          repeating-linear-gradient(90deg, rgba(0, 0, 0, 0.42) 0 2px, transparent 2px 92px),
          repeating-linear-gradient(0deg, rgba(255, 220, 170, 0.05) 0 44px, rgba(0, 0, 0, 0.18) 44px 88px),
          linear-gradient(180deg, #6b452c 0%, #4a2f1c 58%, #2a1810 100%);
        border-top: 3px solid #a8763f;
        box-shadow: inset 0 16px 36px rgba(0, 0, 0, 0.45), 0 -10px 26px rgba(0, 0, 0, 0.32);
      }
      /* the tall window: Paris rooftops at dusk, behind iron mullions */
      .dshn-salon-window {
        position: absolute; right: 11%; top: 7%; width: 236px; height: 300px; z-index: 1;
        border-radius: 110px 110px 4px 4px / 130px 130px 4px 4px;
        border: 9px solid #4a3120;
        background:
          radial-gradient(circle at 70% 26%, #fff4d8 0 16px, rgba(255, 238, 200, 0.45) 17px, transparent 40px),
          radial-gradient(circle at 70% 26%, rgba(255, 238, 200, 0.2), transparent 62%),
          radial-gradient(1.6px 1.6px at 24% 26%, #fff 40%, transparent 60%),
          radial-gradient(1.6px 1.6px at 44% 16%, #fff 40%, transparent 60%),
          radial-gradient(1.4px 1.4px at 34% 52%, #ffe9c9 40%, transparent 60%),
          linear-gradient(180deg, #1d2340 0%, #333a63 34%, #7d5470 64%, #d99070 86%, #f1b184 100%);
        box-shadow: 0 0 44px rgba(255, 186, 120, 0.16), inset 0 0 40px rgba(20, 12, 20, 0.6);
        overflow: hidden;
      }
      .dshn-salon-window::before {
        content: ''; position: absolute; inset: 0; z-index: 2;
        background:
          linear-gradient(90deg, transparent 48%, #3d2a1c 48% 52%, transparent 52%),
          linear-gradient(180deg, transparent 44%, #3d2a1c 44% 46.5%, transparent 46.5%),
          linear-gradient(180deg, transparent 84%, rgba(38, 24, 16, 0.92) 84%);
      }
      .dshn-salon-window::after {
        content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 34%; z-index: 1;
        background: linear-gradient(180deg, #2b2130, #171220);
        clip-path: polygon(0 100%, 0 62%, 6% 62%, 6% 48%, 12% 48%, 12% 66%, 18% 66%, 18% 54%, 26% 54%, 26% 70%, 33% 70%, 33% 44%, 39% 44%, 39% 30%, 42% 30%, 42% 44%, 47% 44%, 47% 64%, 55% 64%, 55% 40%, 62% 40%, 62% 56%, 70% 56%, 70% 36%, 74% 36%, 74% 56%, 82% 56%, 82% 46%, 90% 46%, 90% 62%, 96% 62%, 96% 52%, 100% 52%, 100% 100%);
        opacity: 0.95;
      }
      .dshn-salon-curtain {
        position: absolute; z-index: 3; top: 7%; right: 6.4%; width: 34px; height: 296px;
        border-radius: 3px 3px 20px 20px;
        background:
          repeating-linear-gradient(90deg, rgba(255, 200, 190, 0.22) 0 4px, rgba(120, 40, 60, 0.5) 4px 10px, rgba(190, 90, 108, 0.3) 10px 14px),
          linear-gradient(90deg, #7d2f42, #4e1b2a);
        filter: blur(0.3px);
        transform: rotate(1.2deg);
        box-shadow: -5px 0 20px rgba(0, 0, 0, 0.4);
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
        position: absolute; z-index: 1; border-radius: 4px;
        border: 5px solid #b98b45;
        background: linear-gradient(160deg, #2a211c, #14100d);
        box-shadow: 0 10px 26px rgba(0, 0, 0, 0.5), inset 0 0 0 1px rgba(255, 226, 176, 0.25), 0 0 0 1px rgba(60, 36, 16, 0.6);
      }
      .dshn-salon-frame::after {
        content: ''; position: absolute; inset: 6%; border-radius: 2px;
        background: radial-gradient(60% 60% at 38% 26%, rgba(255, 226, 176, 0.22), transparent 70%);
      }
      .dshn-salon-frame.one { left: 15%; top: 9%; width: 104px; height: 148px; transform: rotate(-1deg); }
      .dshn-salon-frame.one::after {
        background:
          linear-gradient(115deg, transparent 46%, rgba(255, 240, 210, 0.32) 46% 52%, transparent 52%),
          linear-gradient(180deg, rgba(120, 96, 70, 0.55), rgba(46, 34, 26, 0.85));
      }
      .dshn-salon-frame.two { left: 30%; top: 13%; width: 96px; height: 74px; transform: rotate(1.4deg); }
      .dshn-salon-frame.two::after {
        background: linear-gradient(180deg, #7a5a64 0%, #c98d6c 44%, #3d3040 100%);
        opacity: 0.9;
      }
      .dshn-salon-sconce {
        position: absolute; z-index: 2; width: 120px; height: 120px; border-radius: 50%;
        background: radial-gradient(circle, rgba(255, 196, 120, 0.4), rgba(255, 176, 96, 0.14) 42%, transparent 70%);
        filter: blur(7px);
      }
      .dshn-salon-sconce::after {
        content: ''; position: absolute; left: 50%; top: 50%; width: 10px; height: 14px;
        transform: translate(-50%, -50%); border-radius: 50% 50% 40% 40%;
        background: radial-gradient(circle at 50% 30%, #fff8de, #ffca80 70%, transparent 74%);
        box-shadow: 0 0 26px rgba(255, 206, 140, 0.8);
      }
      .dshn-salon-sconce.left { left: 4%; top: 36%; }
      .dshn-salon-sconce.right { right: 4%; top: 36%; }
      /* parquet, laid in a herringbone; the planks warm up under the chandelier */
      .dshn-salon-floor {
        position: absolute; left: 0; right: 0; bottom: 0; height: 48%;
        transform: none;
        clip-path: polygon(20% 0, 80% 0, 116% 100%, -16% 100%);
        background:
          repeating-linear-gradient(45deg, rgba(0, 0, 0, 0.26) 0 2px, transparent 2px 34px),
          repeating-linear-gradient(-45deg, rgba(0, 0, 0, 0.2) 0 2px, transparent 2px 34px),
          repeating-linear-gradient(45deg, rgba(255, 214, 150, 0.05) 0 16px, transparent 16px 34px),
          linear-gradient(180deg, #6b4a30 0%, #4a3120 46%, #2c1c11 100%);
        box-shadow: inset 0 0 90px rgba(20, 10, 4, 0.66);
      }
      .dshn-salon-floor::after {
        content: ''; position: absolute; inset: 0;
        background: radial-gradient(36% 34% at 50% 16%, rgba(255, 196, 140, 0.2), transparent 72%);
      }
      /* a wine-red Persian rug, with a brass border */
      .dshn-salon-rug {
        position: absolute; left: 50%; bottom: 8%; width: min(660px, 72%); height: 240px;
        transform: translateX(-50%) perspective(900px) rotateX(72deg);
        border-radius: 50%;
        background:
          repeating-radial-gradient(circle at 50% 50%, rgba(255, 210, 160, 0.05) 0 8px, transparent 8px 30px),
          radial-gradient(58% 58% at 50% 45%, #6d2a36 0%, #4a1c28 58%, #2e1018 100%);
        border: 3px solid rgba(201, 162, 39, 0.55);
        box-shadow: inset 0 0 46px rgba(0, 0, 0, 0.55), 0 22px 50px rgba(0, 0, 0, 0.4);
      }
      .dshn-salon-floorpool {
        position: absolute; left: 50%; bottom: 8%; width: min(760px, 84%); height: 260px;
        transform: translateX(-50%) perspective(900px) rotateX(74deg);
        border-radius: 50%;
        background: radial-gradient(52% 52% at 50% 40%, rgba(255, 196, 128, 0.16), rgba(255, 170, 96, 0.05) 55%, transparent 74%);
        filter: blur(6px);
        z-index: 0;
      }
      /* the table: marble top, brass rim, a turned pedestal */
      .dshn-salon-table {
        position: absolute; left: 50%; bottom: 17%; width: min(560px, 60%); height: 160px;
        transform: translate(-50%, 0) rotateX(66deg) translateZ(-30px);
        border-radius: 50%;
        background:
          radial-gradient(60% 54% at 50% 34%, rgba(255, 244, 224, 0.5), transparent 62%),
          repeating-linear-gradient(112deg, rgba(120, 96, 72, 0.16) 0 6px, transparent 6px 22px),
          radial-gradient(58% 58% at 50% 40%, #efe2c8 0%, #d8c4a2 56%, #b39a76 100%);
        border: 3px solid #b98b45;
        box-shadow: 0 34px 80px rgba(0, 0, 0, 0.55), inset 0 0 34px rgba(90, 62, 34, 0.3);
      }
      .dshn-salon-table::after {
        content: ''; position: absolute; left: 50%; top: 96%; width: 78px; height: 150px;
        transform: translateX(-50%);
        background: linear-gradient(90deg, #2a1a10, #6b452c 44%, #8a5c38 52%, #3a2415);
        clip-path: polygon(34% 0, 66% 0, 100% 100%, 0 100%);
        z-index: -1;
      }
      .dshn-salon-prop { position: absolute; z-index: 3; }
      .dshn-salon-prop.cup {
        left: calc(50% + 58px); bottom: 27%; width: 34px; height: 30px;
        border-radius: 6px 6px 13px 13px;
        background: linear-gradient(180deg, #fbf7ee, #d9d2c4 62%, #b9b0a0);
        box-shadow: 0 8px 14px rgba(0, 0, 0, 0.35), inset 0 2px 2px rgba(255, 255, 255, 0.7);
      }
      .dshn-salon-prop.cup::after {
        content: ''; position: absolute; right: -12px; top: 5px; width: 14px; height: 14px;
        border: 3px solid #d9d2c4; border-radius: 50%; border-left-color: transparent;
      }
      .dshn-salon-prop.book {
        left: calc(50% - 104px); bottom: 26.5%; width: 70px; height: 13px; border-radius: 2px;
        background: linear-gradient(180deg, #7d2f42, #4e1b2a 60%, #2e1018);
        border-left: 4px solid #d8c4a2;
        box-shadow: 0 8px 14px rgba(0, 0, 0, 0.45);
        transform: rotate(-4deg);
      }
      .dshn-salon-prop.candle {
        left: calc(50% - 12px); bottom: 27.5%; width: 10px; height: 36px; border-radius: 3px;
        background: linear-gradient(180deg, #fbf0d2, #e2c893);
        box-shadow: 0 0 30px 10px rgba(255, 190, 110, 0.22);
      }
      .dshn-salon-prop.candle::after {
        content: ''; position: absolute; left: 50%; top: -11px; width: 8px; height: 12px;
        transform: translateX(-50%); border-radius: 50% 50% 40% 40%;
        background: radial-gradient(circle at 50% 70%, #fff3c8, #ffb15e 60%, transparent 78%);
        filter: blur(0.4px);
      }
      /* two bentwood chairs, waiting at the table */
      .dshn-salon-chair {
        position: absolute; bottom: 20%; width: 120px; height: 190px; z-index: 2;
        border-radius: 50% 50% 0 0 / 34% 34% 0 0;
        background:
          radial-gradient(60% 60% at 50% 30%, rgba(255, 220, 170, 0.16), transparent 70%),
          linear-gradient(180deg, #6b452c, #3a2415 70%, #241408);
        box-shadow: 0 18px 36px rgba(0, 0, 0, 0.45);
        opacity: 0.92;
      }
      .dshn-salon-chair::after {
        content: ''; position: absolute; left: 18%; right: 18%; top: 26%; bottom: 18%;
        border-radius: 50% 50% 0 0 / 30% 30% 0 0;
        border: 3px solid rgba(255, 216, 168, 0.14);
      }
      .dshn-salon-chair.left { left: calc(50% - 300px); transform: rotate(-4deg) perspective(600px) rotateY(24deg); }
      .dshn-salon-chair.right { right: calc(50% - 300px); transform: rotate(4deg) perspective(600px) rotateY(-24deg); }
      .dshn-salon-door {
        position: absolute; left: 6%; bottom: 18%; width: 112px; height: 196px;
        transform: rotateY(16deg) translateZ(-150px);
        border-radius: 54px 54px 2px 2px;
        border: 4px solid #8a5c38;
        background:
          linear-gradient(180deg, #6b452c, #3a2415 62%, #241408),
          radial-gradient(70% 50% at 50% 22%, rgba(255, 196, 140, 0.2), transparent 72%);
        box-shadow: inset 0 0 50px rgba(0, 0, 0, 0.6), 0 0 44px rgba(255, 186, 120, 0.1);
      }
      .dshn-salon-door::after {
        content: ''; position: absolute; left: 50%; bottom: -30px; width: 260px; height: 92px;
        transform: translateX(-50%) perspective(500px) rotateX(64deg);
        background: radial-gradient(50% 50% at 50% 50%, rgba(255, 204, 150, 0.18), transparent 72%);
        filter: blur(4px);
      }
      /* the chandelier: a brass stem, three arms, five candles */
      .dshn-salon-lamp {
        position: absolute; left: 50%; top: 0; z-index: 3; width: 3px; height: 132px;
        transform: translateX(-50%);
        background: linear-gradient(180deg, rgba(201, 162, 39, 0.2), #c9a227 74%, #7a5a12);
      }
      .dshn-salon-lamp::before {
        content: ''; position: absolute; left: 50%; top: 118px; width: 300px; height: 46px;
        transform: translateX(-50%);
        background:
          radial-gradient(7px 9px at 12% 30%, #ffd9a0, rgba(255, 190, 120, 0) 70%),
          radial-gradient(7px 9px at 30% 12%, #ffd9a0, rgba(255, 190, 120, 0) 70%),
          radial-gradient(8px 10px at 50% 34%, #ffe6bd, rgba(255, 190, 120, 0) 70%),
          radial-gradient(7px 9px at 70% 12%, #ffd9a0, rgba(255, 190, 120, 0) 70%),
          radial-gradient(7px 9px at 88% 30%, #ffd9a0, rgba(255, 190, 120, 0) 70%);
        filter: blur(1px);
        box-shadow: 0 0 60px rgba(255, 190, 120, 0.35);
      }
      .dshn-salon-lamp::after {
        content: ''; position: absolute; left: 50%; bottom: -12px; width: 74px; height: 26px;
        transform: translateX(-50%);
        border-radius: 6px 6px 30px 30px;
        background: linear-gradient(180deg, #c9a227, #7a5a12);
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.5), 0 0 40px rgba(255, 196, 120, 0.3);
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
        position: relative; display: flex; align-items: flex-end; justify-content: center;
        width: calc(150px * var(--s, 1));
      }
      .dshn-figure-model {
        position: relative; z-index: 1; display: block; width: 100%; height: auto;
        filter: drop-shadow(0 14px 22px rgba(6, 8, 20, 0.5));
        animation: dshn-breathe 6.4s ease-in-out infinite;
        -webkit-user-drag: none; user-select: none;
      }
      @keyframes dshn-breathe {
        0%, 100% { transform: translateY(0) scale(1); }
        50% { transform: translateY(-2px) scale(1.007); }
      }
      .dshn-figure.talking .dshn-figure-model {
        filter: drop-shadow(0 0 18px rgba(255, 214, 170, 0.5)) drop-shadow(0 14px 22px rgba(6, 8, 20, 0.5));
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
      .dshn-salon-canvas { cursor: grab; touch-action: none; user-select: none;
        position: absolute; inset: 0; width: 100%; height: 100%; display: block;
      }
      .dshn-salon-figures {
        position: absolute; inset: 0; z-index: 3; pointer-events: none;
      }
      .dshn-salon-figures .dshn-salon-person {
        position: absolute; left: 0; top: 0; bottom: auto; right: auto;
        display: flex; flex-direction: column; align-items: center; gap: 2px;
        transform-origin: 50% 100%; will-change: transform, opacity;
      }
      .dshn-salon-figures .dshn-salon-person .dshn-figure-bubble { position: relative; }
      .dshn-salon-author {
        position: absolute; left: 50%; bottom: 108px; transform: translateX(-50%);
        z-index: 4; pointer-events: none; max-width: min(560px, 70%);
      }
      .dshn-salon-empty {
        position: absolute; left: 50%; top: 33%; transform: translateX(-50%); z-index: 5;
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
     * Chibi models: one drawing, many costumes.
     *
     * Every guest gets the same body plan (a big head, a small bust) and a look derived from its id —
     * so the room reads as one cast of models, not a pile of unrelated pictures. The host always wears
     * the whale-maid look. Faces are inline SVG: no files, no network, deterministic.
     */
    const SALON_LOOKS = [
      { hair: '#3c56b8', hair2: '#7c96ef', eye: '#2c5ad0', skin: '#ffe3d3', skin2: '#f6c3ac', cloth: '#1e2a54', accent: '#ff9dbb', extra: 'maid' },
      { hair: '#8a5a3c', hair2: '#c08a62', eye: '#6b4326', skin: '#ffdfc9', skin2: '#f0bda2', cloth: '#3b2f2a', accent: '#c9a227', extra: 'laurel' },
      { hair: '#26262e', hair2: '#5d5d6e', eye: '#3a3a46', skin: '#ffdfc9', skin2: '#edb9a0', cloth: '#2b2b33', accent: '#8fa3c8', extra: 'glasses' },
      { hair: '#7a2f2a', hair2: '#c76a4e', eye: '#a8452f', skin: '#ffe2cf', skin2: '#f2c0a6', cloth: '#3d2438', accent: '#e0b25c', extra: 'shawl' },
      { hair: '#2f6b58', hair2: '#69ad8c', eye: '#2f7d63', skin: '#ffe4d2', skin2: '#f3c1a7', cloth: '#243b34', accent: '#d9c27a', extra: 'beret' },
      { hair: '#5d4a8f', hair2: '#9a86cf', eye: '#5a4bb0', skin: '#ffe0cd', skin2: '#f0bba2', cloth: '#2a2545', accent: '#ffd27a', extra: 'flower' },
    ]

    function salonLookFor(id, host) {
      const look = host === true ? SALON_LOOKS[0] : SALON_LOOKS[salonHue(id) % SALON_LOOKS.length]
      // every guest is a whale girl: blue hair, a different dress.
      return { ...look, hair: '#4f74dd', hair2: '#93b0ff' }
    }

    function salonFigureSvg(look) {
      const head = look.extra === 'maid'
        ? `<path d="M52 74 Q110 34 168 74 L168 62 Q110 20 52 62 Z" fill="#fdfbf6"/>
           <path d="M52 62 Q110 22 168 62" stroke="#e7dfd0" stroke-width="7" fill="none" stroke-dasharray="2 9" stroke-linecap="round"/>`
        : look.extra === 'laurel'
          ? `<path d="M54 86 Q70 56 110 48 Q150 56 166 86" stroke="${look.accent}" stroke-width="7" fill="none" stroke-linecap="round"/>
             <g fill="${look.accent}"><ellipse cx="66" cy="70" rx="7" ry="12" transform="rotate(-40 66 70)"/><ellipse cx="86" cy="56" rx="7" ry="12" transform="rotate(-20 86 56)"/><ellipse cx="134" cy="56" rx="7" ry="12" transform="rotate(20 134 56)"/><ellipse cx="154" cy="70" rx="7" ry="12" transform="rotate(40 154 70)"/></g>`
          : look.extra === 'glasses'
            ? `<g fill="none" stroke="#3a3a46" stroke-width="4"><circle cx="86" cy="120" r="21"/><circle cx="134" cy="120" r="21"/><path d="M107 118 Q110 114 113 118"/></g>`
            : look.extra === 'shawl'
              ? `<path d="M44 168 Q110 150 176 168 L176 214 Q110 196 44 214 Z" fill="${look.accent}" opacity="0.42"/>`
              : look.extra === 'beret'
                ? `<path d="M58 76 Q74 40 128 44 Q168 48 168 76 Q120 64 58 76 Z" fill="${look.cloth}"/><circle cx="138" cy="46" r="6" fill="${look.accent}"/>`
                : look.extra === 'flower'
                  ? `<g transform="translate(148 74)"><circle r="9" fill="${look.accent}"/><circle cx="10" cy="4" r="8" fill="${look.accent}"/><circle cx="-10" cy="4" r="8" fill="${look.accent}"/><circle cx="0" cy="-10" r="8" fill="${look.accent}"/><circle cx="0" cy="0" r="4" fill="#fff3d0"/></g>`
                  : ''
      const tail = look.extra === 'maid'
        ? `<path d="M176 214 Q206 202 208 226 Q196 246 168 240 Z" fill="${look.hair}"/>`
        : ''
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 262" preserveAspectRatio="xMidYMax meet">
        <defs>
          <linearGradient id="hair" x1="0" y1="0" x2="0.2" y2="1"><stop offset="0" stop-color="${look.hair2}"/><stop offset="0.55" stop-color="${look.hair}"/><stop offset="1" stop-color="${look.hair}"/></linearGradient>
          <radialGradient id="skin" cx="0.5" cy="0.36" r="0.68"><stop offset="0" stop-color="${look.skin}"/><stop offset="0.72" stop-color="${look.skin}"/><stop offset="1" stop-color="${look.skin2}"/></radialGradient>
          <linearGradient id="cloth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${look.cloth}" stop-opacity="0.92"/><stop offset="1" stop-color="${look.cloth}"/></linearGradient>
        </defs>
        <path d="M110 16 C 58 16 38 58 38 104 C 38 158 26 202 20 252 L 200 252 C 194 202 182 158 182 104 C 182 58 162 16 110 16 Z" fill="url(#hair)"/>
        <rect x="94" y="146" width="32" height="34" rx="12" fill="${look.skin2}"/>
        <path d="M110 172 C 70 172 44 194 40 236 L 40 262 L 180 262 L 180 236 C 176 194 150 172 110 172 Z" fill="url(#cloth)"/>
        <path d="M84 178 L110 208 L136 178 L128 172 L110 194 L92 172 Z" fill="#fdfbf6" opacity="0.92"/>
        <circle cx="110" cy="206" r="5" fill="${look.accent}"/>
        ${tail}
        <ellipse cx="110" cy="112" rx="57" ry="55" fill="url(#skin)"/>
        <ellipse cx="54" cy="120" rx="9" ry="13" fill="${look.skin2}"/>
        <ellipse cx="166" cy="120" rx="9" ry="13" fill="${look.skin2}"/>
        <path d="M110 48 C 70 48 50 76 50 104 C 50 112 51 118 54 124 C 58 100 68 86 82 78 C 94 96 126 96 138 78 C 152 86 162 100 166 124 C 169 118 170 112 170 104 C 170 76 150 48 110 48 Z" fill="url(#hair)"/>
        <path d="M52 104 C 46 132 50 158 62 174 C 66 150 62 128 58 112 Z" fill="${look.hair}"/>
        <path d="M168 104 C 174 132 170 158 158 174 C 154 150 158 128 162 112 Z" fill="${look.hair}"/>
        <ellipse cx="87" cy="120" rx="16" ry="18" fill="#fffdf8"/>
        <ellipse cx="133" cy="120" rx="16" ry="18" fill="#fffdf8"/>
        <circle cx="87" cy="121" r="11.5" fill="${look.eye}"/>
        <circle cx="133" cy="121" r="11.5" fill="${look.eye}"/>
        <circle cx="87" cy="122" r="6" fill="#1c2033"/>
        <circle cx="133" cy="122" r="6" fill="#1c2033"/>
        <circle cx="83" cy="117" r="4.4" fill="#ffffff"/>
        <circle cx="129" cy="117" r="4.4" fill="#ffffff"/>
        <circle cx="91" cy="126" r="2" fill="#ffffff" opacity="0.8"/>
        <circle cx="137" cy="126" r="2" fill="#ffffff" opacity="0.8"/>
        <path d="M74 100 Q87 94 100 100" stroke="#4a3b3b" stroke-width="3.2" fill="none" stroke-linecap="round"/>
        <path d="M120 100 Q133 94 146 100" stroke="#4a3b3b" stroke-width="3.2" fill="none" stroke-linecap="round"/>
        <ellipse cx="72" cy="140" rx="10" ry="5" fill="#ff9d9d" opacity="0.35"/>
        <ellipse cx="148" cy="140" rx="10" ry="5" fill="#ff9d9d" opacity="0.35"/>
        <path d="M102 145 Q110 152 118 145" stroke="#a34a44" stroke-width="3" fill="none" stroke-linecap="round"/>
        ${head}
      </svg>`
    }

    function salonFigureFigure(look) {
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(salonFigureSvg(look))}`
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
    /**
     * Keeps a rendering failure inside the room: without it React unmounts the whole
     * panel and the author loses the note. The fallback names the error, so a broken
     * WebGL context is diagnosable instead of silent.
     */
    class SalonBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { error: null }
      }

      static getDerivedStateFromError(error) {
        return { error }
      }

      componentDidCatch(error) {
        try {
          console.error('[salon]', error)
        } catch {
          /* the console may be closed */
        }
      }

      render() {
        if (this.state.error !== null) {
          const message = String(this.state.error?.message ?? this.state.error).slice(0, 240)
          return h(
            'div',
            { className: 'dshn-salon dshn-salon-failed' },
            h('div', { className: 'dshn-salon-status' }, `会客厅启动失败：${message}`),
            h(
              'button',
              { type: 'button', className: 'dshn-salon-icon close', onClick: () => this.props.onClose?.() },
              '×',
            ),
          )
        }
        return this.props.children
      }
    }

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
      const stageRef = useRef(null)
      const canvasRef = useRef(null)
      const overlayRef = useRef(null)
      const figureEls = useRef({})

      // The room is a WebGL scene; the words are DOM. This effect owns the stage, the next one keeps
      // the seats in sync with the room, and the last one lights up whoever is speaking.
      useEffect(() => {
        const canvas = canvasRef.current
        if (canvas === null || typeof salonStage !== 'function') return undefined
        let stage = null
        try {
          stage = salonStage(canvas, overlayRef.current)
        } catch (error) {
          // A failed WebGL context must not take the whole panel down with it: say so in
          // the status line and leave the DOM overlay alone.
          say(`3D 房间启动失败：${String(error?.message ?? error).slice(0, 120)}`)
          return undefined
        }
        stageRef.current = stage
        for (const [who, element] of Object.entries(figureEls.current)) stage.mirror(who, element)
        return () => {
          stageRef.current = null
          stage.dispose()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [])

      useEffect(() => {
        const stage = stageRef.current
        if (stage === null) return
        const roster = [{ id: 'host', name: t0.convenorName, host: true }]
        for (const id of seated) {
          const entry = people.find((item) => item.id === id)
          if (entry !== undefined) roster.push({ id: entry.id, name: salonName(entry, lang), portrait: entry.portrait ?? '' })
        }
        stage.sync(roster)
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [people, seated, lang])

      useEffect(() => {
        const stage = stageRef.current
        if (stage === null) return
        if (speaking === '') stage.setTalking('', false)
        else stage.setTalking(speaking, true)
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [speaking])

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

      const figureOf = ({ key, who, name, host, talking }) => {
        const bubble = lastBubble(who)
        const classes = ['dshn-salon-person', 'dshn-figure']
        if (host === true) classes.push('host')
        if (talking === true) classes.push('talking')
        return h(
          'div',
          {
            key,
            className: classes.join(' '),
            ref: (element) => {
              if (element === null || element === undefined) {
                delete figureEls.current[who]
                if (stageRef.current !== null) stageRef.current.mirror(who, null)
                return
              }
              figureEls.current[who] = element
              if (stageRef.current !== null) stageRef.current.mirror(who, element)
            },
          },
          bubble === null ? null : h('div', { className: 'dshn-figure-bubble' }, bubble.text),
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
                  : ` `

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
            h('canvas', { className: 'dshn-salon-canvas', ref: canvasRef }),
            h('div', { className: 'dshn-salon-vignette' }),
            h(
              'div',
              { className: 'dshn-salon-figures', ref: overlayRef },
              figureOf({
                key: 'host',
                who: 'host',
                name: t0.convenorName,
                host: true,
                talking: busy === 'host' || speaking === 'host',
              }),
              rooms.map((entry) =>
                figureOf({
                  key: entry.id,
                  who: entry.id,
                  name: salonName(entry, lang),
                  talking: busy === entry.id || speaking === entry.id,
                }),
              ),
              leavingRooms.map((entry) =>
                figureOf({
                  key: `leaving-${entry.id}`,
                  who: entry.id,
                  name: salonName(entry, lang),
                }),
              ),
            ),
            lastBubble('author') === null
              ? null
              : h(
                  'div',
                  { className: 'dshn-salon-author' },
                  h('div', { className: 'dshn-figure-bubble self' }, lastBubble('author').text),
                ),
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
