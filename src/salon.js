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
        position: relative; display: flex; flex-direction: column; width: 100%; height: 100%;
        padding-top: 42px;
        overflow: hidden; background:
          radial-gradient(120% 80% at 50% 108%, color-mix(in srgb, var(--dsw-alias-bg-layer-2) 88%, transparent), transparent 62%),
          radial-gradient(90% 70% at 50% -10%, color-mix(in srgb, var(--dsw-alias-bg-layer-1) 72%, transparent), transparent 68%),
          var(--dsw-alias-bg-base);
      }
      .dshn-salon-head {
        position: relative; z-index: 4; display: flex; align-items: center; justify-content: space-between; gap: 16px;
        padding: 16px 22px 12px;
      }
      .dshn-salon-title { font-size: 15px; font-weight: 620; color: var(--dsw-alias-label-primary); letter-spacing: 0.02em; }
      .dshn-salon-sub { margin-top: 3px; font-size: 12px; color: var(--dsw-alias-label-secondary); opacity: 0.8; }
      .dshn-salon-head-actions { display: flex; gap: 6px; }
      .dshn-salon-icon {
        display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px;
        border-radius: 10px; border: 1px solid transparent; background: transparent; cursor: pointer;
        color: var(--dsw-alias-label-secondary); font-size: 16px; line-height: 1;
      }
      .dshn-salon-icon:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }

      /* ---- the room: a box with depth, built from planes, not from a canvas ---- */
      .dshn-salon-scene {
        position: relative; flex: 1; min-height: 0; overflow: hidden;
        perspective: 1000px; perspective-origin: 50% 42%;
      }
      .dshn-salon-backwall {
        position: absolute; left: 6%; right: 6%; top: 4%; bottom: 30%;
        border-radius: 10px 10px 2px 2px;
        background:
          linear-gradient(180deg, color-mix(in srgb, var(--dsw-alias-bg-layer-2) 70%, transparent), transparent 78%),
          radial-gradient(70% 60% at 50% 30%, color-mix(in srgb, var(--dsw-alias-bg-layer-1) 60%, transparent), transparent 70%);
        border: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1) 60%, transparent);
        transform: translateZ(-320px) scale(1.06);
      }
      .dshn-salon-floor {
        position: absolute; left: -24%; right: -24%; bottom: -12%; height: 62%;
        background:
          linear-gradient(180deg, transparent, color-mix(in srgb, var(--dsw-alias-bg-layer-2) 42%, transparent) 44%, color-mix(in srgb, var(--dsw-alias-bg-layer-2) 74%, transparent));
        clip-path: polygon(34% 0, 66% 0, 100% 100%, 0 100%);
        transform: translateZ(-40px);
        border-top: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1) 55%, transparent);
      }
      .dshn-salon-table {
        position: absolute; left: 50%; bottom: 16%; width: min(560px, 62%); height: 150px;
        transform: translate(-50%, 0) rotateX(66deg) translateZ(-30px);
        border-radius: 50%;
        background: radial-gradient(60% 60% at 50% 40%, color-mix(in srgb, var(--dsw-alias-bg-layer-2) 92%, transparent), color-mix(in srgb, var(--dsw-alias-bg-layer-1) 60%, transparent) 72%);
        border: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1) 60%, transparent);
        box-shadow: 0 30px 80px rgba(0, 0, 0, 0.35);
      }
      .dshn-salon-door {
        position: absolute; left: 9%; bottom: 20%; width: 96px; height: 168px;
        transform: rotateY(24deg) translateZ(-150px);
        border-radius: 6px 6px 0 0; border: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1) 50%, transparent);
        background: linear-gradient(180deg, color-mix(in srgb, var(--dsw-alias-bg-layer-2) 70%, transparent), transparent 85%);
        box-shadow: inset 0 0 40px rgba(0, 0, 0, 0.35);
      }
      .dshn-salon-door::after {
        content: ''; position: absolute; inset: 8px 8px 0; border-radius: 4px 4px 0 0;
        background: radial-gradient(70% 50% at 50% 22%, color-mix(in srgb, var(--dsw-alias-brand-primary) 26%, transparent), transparent 72%);
        opacity: 0.5;
      }

      /* ---- figures: people, not list rows ---- */
      .dshn-figure {
        position: absolute; left: 50%; bottom: 21%;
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
      .dshn-figure.host { bottom: 46%; z-index: 1; }
      .dshn-figure.self { bottom: 3%; z-index: 6; }
      .dshn-figure-body {
        position: relative; display: flex; align-items: flex-start; justify-content: center;
        width: calc(96px * var(--s, 1)); height: calc(118px * var(--s, 1));
      }
      .dshn-figure-shoulders {
        position: absolute; bottom: 0; left: 50%; transform: translateX(-50%);
        width: 78px; height: 62px; border-radius: 38px 38px 10px 10px;
        background: linear-gradient(180deg, hsl(var(--hue, 220) 30% 34%), hsl(var(--hue, 220) 26% 22%));
        box-shadow: 0 14px 30px rgba(0, 0, 0, 0.32);
      }
      .dshn-figure-head {
        position: relative; z-index: 1; display: flex; align-items: center; justify-content: center;
        width: 54px; height: 54px; border-radius: 50%; margin-top: 4px;
        background: hsl(var(--hue, 220) 34% 30%); color: #fff; font-size: 17px; font-weight: 620;
        border: 1px solid color-mix(in srgb, #fff 16%, transparent);
        box-shadow: inset 0 -10px 18px rgba(0, 0, 0, 0.28), 0 8px 22px rgba(0, 0, 0, 0.3);
        overflow: hidden;
      }
      .dshn-figure-head img { width: 100%; height: 100%; object-fit: cover; }
      .dshn-figure.host .dshn-figure-head { background: linear-gradient(180deg, var(--dsw-alias-brand-primary), color-mix(in srgb, var(--dsw-alias-brand-primary) 70%, #000)); color: var(--dsw-alias-bg-base); }
      .dshn-figure.self .dshn-figure-head { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
      .dshn-figure-name {
        max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        padding: 2px 8px; border-radius: 999px; font-size: 11.5px;
        background: color-mix(in srgb, var(--dsw-alias-bg-base) 66%, transparent);
        color: var(--dsw-alias-label-secondary); backdrop-filter: blur(6px);
      }
      .dshn-figure.talking .dshn-figure-head { box-shadow: 0 0 0 2px var(--dsw-alias-bg-base), 0 0 0 4px hsl(var(--hue, 220) 52% 58%), 0 10px 26px rgba(0, 0, 0, 0.36); }
      .dshn-figure.talking .dshn-figure-name { color: var(--dsw-alias-label-primary); }
      .dshn-figure-bubble {
        position: absolute; bottom: calc(100% + 6px); left: 50%; transform: translateX(-50%);
        width: max-content; max-width: 300px; padding: 10px 13px; border-radius: 14px;
        background: color-mix(in srgb, var(--dsw-alias-bg-base) 88%, transparent);
        border: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1) 80%, transparent);
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.36); backdrop-filter: blur(10px);
        font-size: 13px; line-height: 1.6; color: var(--dsw-alias-label-primary);
        white-space: pre-wrap; overflow-wrap: anywhere; animation: dshn-bubble-in 260ms ease both;
      }
      .dshn-figure-bubble.self { background: var(--dsw-alias-bg-layer-2); }
      @keyframes dshn-bubble-in { from { opacity: 0; transform: translateX(-50%) translateY(6px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }

      .dshn-salon-status {
        position: absolute; left: 22px; bottom: 84px; z-index: 5;
        max-width: 46%; font-size: 12px; color: var(--dsw-alias-label-secondary);
        text-shadow: 0 1px 8px rgba(0, 0, 0, 0.5);
      }
      .dshn-salon-compose {
        position: relative; z-index: 7; display: flex; align-items: center; gap: 10px;
        margin: 0 auto 22px; padding: 10px 12px; width: min(760px, calc(100% - 44px));
        border-radius: 16px; border: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1) 80%, transparent);
        background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 86%, transparent);
        backdrop-filter: blur(14px); box-shadow: 0 18px 50px rgba(0, 0, 0, 0.32);
      }
      .dshn-salon-mic {
        flex: none; display: inline-flex; align-items: center; justify-content: center;
        width: 40px; height: 40px; border-radius: 50%; cursor: pointer; font-size: 15px;
        border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-base);
        color: var(--dsw-alias-label-primary);
      }
      .dshn-salon-mic.on { background: var(--dsw-alias-state-success-primary); border-color: transparent; color: var(--dsw-alias-bg-base); animation: dshn-mic-pulse 1.6s ease infinite; }
      @keyframes dshn-mic-pulse { 0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, transparent); } 50% { box-shadow: 0 0 0 8px transparent; } }
      .dshn-salon-input {
        flex: 1; min-width: 0; height: 40px; padding: 0 14px; border-radius: 11px;
        border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base);
        color: var(--dsw-alias-label-primary); font-size: 13.5px; outline: none;
      }
      .dshn-salon-input:focus { border-color: var(--dsw-alias-border-l2); }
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
        flex: none; height: 40px; padding: 0 16px; border-radius: 11px; cursor: pointer;
        border: 1px solid transparent; background: var(--dsw-alias-brand-primary);
        color: var(--dsw-alias-bg-base); font-size: 13px; font-weight: 600;
      }
      .dshn-salon-send:disabled { opacity: 0.4; cursor: default; }
      .dshn-salon-sheet select { margin: 4px 0 6px; width: 100%; }
      .dshn-salon-empty {
        position: absolute; left: 50%; top: 54%; transform: translateX(-50%); z-index: 2;
        font-size: 13px; color: var(--dsw-alias-label-secondary); opacity: 0.72; text-align: center;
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
            h('div', { className: 'dshn-figure-shoulders' }),
            h(
              'div',
              { className: 'dshn-figure-head' },
              typeof portrait === 'string' && portrait !== '' ? h('img', { src: portrait, alt: name }) : salonInitials(name),
            ),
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
            h('div', { className: 'dshn-salon-backwall' }),
            h('div', { className: 'dshn-salon-door' }),
            h('div', { className: 'dshn-salon-floor' }),
            h('div', { className: 'dshn-salon-table' }),
            figureOf({
              key: 'host',
              who: 'host',
              name: t0.convenorName,
              host: true,
              x: 0,
              z: -300,
              s: 0.84,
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
                s: 0.78,
                walking: true,
              }),
            ),
            figureOf({ key: 'self', who: 'author', name: t0.salonYou, self: true, x: 0, z: 120, s: 0.82 }),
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
