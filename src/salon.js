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
        position: fixed; inset: 0; z-index: 90; display: flex; align-items: center; justify-content: center;
        padding: 24px; background: color-mix(in srgb, var(--dsw-alias-bg-base) 76%, transparent);
        backdrop-filter: blur(10px);
      }
      .dshn-salon {
        position: relative; display: flex; flex-direction: column; width: min(900px, 100%);
        height: min(760px, 100%); overflow: hidden; border-radius: 18px;
        border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base);
        box-shadow: 0 30px 90px rgba(0, 0, 0, 0.38);
      }
      .dshn-salon-head {
        display: flex; align-items: center; justify-content: space-between; gap: 16px;
        padding: 18px 22px 14px; border-bottom: 1px solid var(--dsw-alias-border-l1);
      }
      .dshn-salon-title { font-size: 17px; font-weight: 650; color: var(--dsw-alias-label-primary); letter-spacing: 0.01em; }
      .dshn-salon-sub { margin-top: 4px; font-size: 12.5px; color: var(--dsw-alias-label-secondary); }
      .dshn-salon-head-actions { display: flex; gap: 6px; }
      .dshn-salon-icon {
        display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px;
        border-radius: 9px; border: 1px solid transparent; background: transparent; cursor: pointer;
        color: var(--dsw-alias-label-secondary); font-size: 16px; line-height: 1;
      }
      .dshn-salon-icon:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
      .dshn-salon-stage {
        display: flex; align-items: flex-end; justify-content: center; gap: 26px;
        padding: 22px 22px 14px; background:
          radial-gradient(120% 90% at 50% 0%, var(--dsw-alias-bg-layer-2), transparent 70%);
      }
      .dshn-salon-person { display: flex; flex-direction: column; align-items: center; gap: 7px; width: 92px; }
      .dshn-salon-avatar {
        position: relative; display: flex; align-items: center; justify-content: center;
        width: 54px; height: 54px; border-radius: 50%; font-size: 18px; font-weight: 620;
        color: #fff; letter-spacing: 0.02em; box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28);
        transition: transform 160ms ease, box-shadow 160ms ease;
      }
      .dshn-salon-person.talking .dshn-salon-avatar { transform: translateY(-2px) scale(1.04); box-shadow: 0 0 0 3px var(--dsw-alias-bg-base), 0 0 0 5px currentColor; }
      .dshn-salon-person.host .dshn-salon-avatar { background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); }
      .dshn-salon-name {
        max-width: 92px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        font-size: 12px; color: var(--dsw-alias-label-secondary);
      }
      .dshn-salon-room {
        display: flex; align-items: baseline; gap: 10px; padding: 0 22px 12px;
        font-size: 12px; color: var(--dsw-alias-label-secondary);
      }
      .dshn-salon-room-names { color: var(--dsw-alias-label-primary); opacity: 0.8; }
      .dshn-salon-lines { flex: 1; overflow-y: auto; padding: 4px 22px 16px; display: flex; flex-direction: column; gap: 12px; }
      .dshn-salon-empty { margin-top: 18px; font-size: 13px; color: var(--dsw-alias-label-secondary); }
      .dshn-salon-line { display: flex; gap: 10px; max-width: 86%; }
      .dshn-salon-line.author { align-self: flex-end; flex-direction: row-reverse; }
      .dshn-salon-dot {
        flex: none; display: inline-flex; align-items: center; justify-content: center;
        width: 26px; height: 26px; border-radius: 50%; font-size: 11px; font-weight: 620;
        color: #fff; margin-top: 2px;
      }
      .dshn-salon-bubble {
        padding: 9px 13px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l1);
        background: var(--dsw-alias-bg-layer-1); font-size: 13.5px; line-height: 1.65;
        color: var(--dsw-alias-label-primary); white-space: pre-wrap; overflow-wrap: anywhere;
      }
      .dshn-salon-line.author .dshn-salon-bubble { background: var(--dsw-alias-bg-layer-2); }
      .dshn-salon-who { margin-bottom: 4px; font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
      .dshn-salon-line.author .dshn-salon-who { text-align: right; }
      .dshn-salon-status {
        min-height: 18px; padding: 0 22px 8px; font-size: 12px; color: var(--dsw-alias-label-secondary);
      }
      .dshn-salon-compose {
        display: flex; align-items: center; gap: 10px; padding: 12px 18px 16px;
        border-top: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1);
      }
      .dshn-salon-mic {
        flex: none; display: inline-flex; align-items: center; justify-content: center;
        width: 38px; height: 38px; border-radius: 50%; cursor: pointer; font-size: 15px;
        border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-base);
        color: var(--dsw-alias-label-primary);
      }
      .dshn-salon-mic.on { background: var(--dsw-alias-state-success-primary); border-color: transparent; color: var(--dsw-alias-bg-base); }
      .dshn-salon-input {
        flex: 1; min-width: 0; height: 38px; padding: 0 14px; border-radius: 10px;
        border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base);
        color: var(--dsw-alias-label-primary); font-size: 13.5px; outline: none;
      }
      .dshn-salon-input:focus { border-color: var(--dsw-alias-border-l2); }
      .dshn-salon-sheet {
        position: absolute; top: 62px; right: 16px; width: 300px; padding: 14px;
        border-radius: 14px; border: 1px solid var(--dsw-alias-border-l1);
        background: var(--dsw-alias-bg-layer-1); box-shadow: 0 18px 50px rgba(0, 0, 0, 0.34); z-index: 2;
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
        flex: none; height: 38px; padding: 0 16px; border-radius: 10px; cursor: pointer;
        border: 1px solid transparent; background: var(--dsw-alias-brand-primary);
        color: var(--dsw-alias-bg-base); font-size: 13px; font-weight: 600;
      }
      .dshn-salon-send:disabled { opacity: 0.4; cursor: default; }
      .dshn-salon-sheet select { margin: 4px 0 6px; width: 100%; }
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
        return (words.length > 1 ? words[0][0] + words[1][0] : text.slice(0, 2)).toUpperCase()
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
      const generation = useRef(0)
      const roomRef = useRef([])
      const planRef = useRef(null)
      const memory = useRef({})
      const micRef = useRef({ stream: null, ctx: null, analyser: null, recorder: null, chunks: [], startedAt: 0, lastLoudAt: 0, timer: 0, abort: null, stopped: false, committing: false, pending: '' })
      const listRef = useRef(null)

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

      const say = (text) => setNotice(String(text ?? ''))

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
        } catch {
          plan = null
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
          } catch {
            answer = null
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
      const status =
        notice !== ''
          ? notice
          : transcribing
            ? t0.salonTranscribing
            : busy !== ''
              ? t0.salonBusy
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
            { className: 'dshn-salon-stage' },
            h(
              'div',
              { className: busy === 'host' || speaking === 'host' ? 'dshn-salon-person host talking' : 'dshn-salon-person host' },
              h('div', { className: 'dshn-salon-avatar' }, salonInitials(t0.convenorName)),
              h('div', { className: 'dshn-salon-name' }, t0.convenorName),
            ),
            rooms.map((entry) =>
              h(
                'div',
                { key: entry.id, className: busy === entry.id || speaking === entry.id ? 'dshn-salon-person talking' : 'dshn-salon-person' },
                h(
                  'div',
                  {
                    className: 'dshn-salon-avatar',
                    style: { background: `hsl(${salonHue(entry.id)} 42% 34%)`, color: '#fff' },
                  },
                  salonInitials(salonName(entry, lang)),
                ),
                h('div', { className: 'dshn-salon-name' }, salonName(entry, lang)),
              ),
            ),
          ),
          h(
            'div',
            { className: 'dshn-salon-room' },
            h('span', null, t0.salonRoom),
            h('span', { className: 'dshn-salon-room-names' }, rooms.length === 0 ? t0.salonNobody : rooms.map((entry) => salonName(entry, lang)).join(' · ')),
          ),
          h(
            'div',
            { className: 'dshn-salon-lines', ref: listRef },
            lines.length === 0
              ? h('div', { className: 'dshn-salon-empty' }, t0.salonEmpty)
              : lines.map((line) =>
                  h(
                    'div',
                    { key: line.key, className: line.who === 'author' ? 'dshn-salon-line author' : 'dshn-salon-line' },
                    h(
                      'span',
                      {
                        className: 'dshn-salon-dot',
                        style:
                          line.who === 'author'
                            ? { background: 'var(--dsw-alias-label-secondary)' }
                            : line.who === 'host'
                              ? { background: 'var(--dsw-alias-brand-primary)', color: 'var(--dsw-alias-bg-base)' }
                              : { background: `hsl(${salonHue(line.who)} 42% 34%)` },
                      },
                      salonInitials(line.name),
                    ),
                    h('div', null, h('div', { className: 'dshn-salon-who' }, line.name), h('div', { className: 'dshn-salon-bubble' }, line.text)),
                  ),
                ),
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
