    /**
     * The salon's room, rendered with three.js.
     *
     * three itself is a local constant of the bundle factory (see build.mjs): the
     * panel factory is re-executed by a hot reload, and a loader-level registration
     * would throw on the second run as a duplicate.
     *
     * The room is a real perspective scene (floor, three walls, ceiling, a window
     * onto a Paris dusk, a marble table, chairs, a chandelier and two sconces),
     * lit by a warm key light and a cool spill from the window. The people are
     * small mesh dolls — chibi proportions built from primitives, with a toon
     * gradient and an ink outline — because they have to walk in and out of the
     * room while the room keeps real perspective.
     *
     * Everything is built here and returned as a small handle: `sync` re-seats the
     * room, `anchors` reports where a head is on screen so the DOM can pin a speech
     * bubble to it, `dispose` frees every GPU resource. No React state is touched
     * from the render loop.
     */
    const SALON_SEATS = [
      { x: -1.5, y: 0.16, z: -2.05, h: 1.62 },
      { x: 1.5, y: 0.16, z: -2.05, h: 1.62 },
      { x: 0.0, y: 0.12, z: -2.45, h: 1.58 },
    ]
    const SALON_HOST_SEAT = { x: -0.95, y: 0, z: -2.6, h: 2.02 }

    /** A canvas texture painted by `draw`, already flipped and colour-managed for three. */
    function salonCanvasTexture(size, draw) {
      const canvas = document.createElement('canvas')
      canvas.width = size[0]
      canvas.height = size[1]
      const ctx = canvas.getContext('2d')
      if (ctx === null) return null
      draw(ctx, size[0], size[1])
      const texture = new THREE.CanvasTexture(canvas)
      texture.encoding = THREE.sRGBEncoding
      texture.anisotropy = 4
      return texture
    }

    function salonPlaster(ctx, w, h) {
      const gradient = ctx.createLinearGradient(0, 0, 0, h)
      gradient.addColorStop(0, '#efe3c9')
      gradient.addColorStop(0.55, '#e3d2b2')
      gradient.addColorStop(1, '#c9b08a')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 900; i += 1) {
        const x = Math.random() * w
        const y = Math.random() * h
        const a = Math.random() * 0.05
        ctx.fillStyle = `rgba(90, 64, 40, ${a})`
        ctx.fillRect(x, y, 2, 2)
      }
    }

    function salonWood(ctx, w, h) {
      const gradient = ctx.createLinearGradient(0, 0, 0, h)
      gradient.addColorStop(0, '#6b452c')
      gradient.addColorStop(0.6, '#4d301d')
      gradient.addColorStop(1, '#2a1810')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, w, h)
      for (let x = 0; x < w; x += 64) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)'
        ctx.fillRect(x, 0, 2, h)
        ctx.fillStyle = 'rgba(255, 220, 170, 0.04)'
        ctx.fillRect(x + 3, 0, 1, h)
      }
      for (let i = 0; i < 240; i += 1) {
        ctx.fillStyle = `rgba(20, 10, 4, ${Math.random() * 0.16})`
        ctx.fillRect(Math.random() * w, Math.random() * h, 30 + Math.random() * 60, 1)
      }
    }

    function salonHerringbone(ctx, w, h) {
      ctx.fillStyle = '#3a2417'
      ctx.fillRect(0, 0, w, h)
      const plank = 56
      for (let y = -plank; y < h + plank; y += plank) {
        for (let x = -plank; x < w + plank; x += plank) {
          const flip = ((x / plank) + (y / plank)) % 2 === 0
          ctx.save()
          ctx.translate(x, y)
          ctx.rotate(flip ? Math.PI / 4 : -Math.PI / 4)
          const shade = 0.55 + Math.random() * 0.3
          ctx.fillStyle = `rgb(${Math.round(96 * shade + 30)}, ${Math.round(62 * shade + 20)}, ${Math.round(38 * shade + 12)})`
          ctx.fillRect(-plank / 2, -plank / 6, plank, plank / 3)
          ctx.strokeStyle = 'rgba(20, 10, 4, 0.5)'
          ctx.lineWidth = 1
          ctx.strokeRect(-plank / 2, -plank / 6, plank, plank / 3)
          ctx.restore()
        }
      }
    }

    function salonRugTexture(ctx, w, h) {
      ctx.fillStyle = '#4c1c28'
      ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = '#c9a227'
      ctx.lineWidth = 6
      ctx.strokeRect(14, 14, w - 28, h - 28)
      ctx.lineWidth = 2
      ctx.strokeRect(30, 30, w - 60, h - 60)
      ctx.strokeStyle = 'rgba(201, 162, 39, 0.5)'
      for (let i = 0; i < 8; i += 1) {
        ctx.beginPath()
        ctx.arc(w / 2, h / 2, 26 + i * 14, 0, Math.PI * 2)
        ctx.stroke()
      }
      for (let i = 0; i < 60; i += 1) {
        ctx.fillStyle = `rgba(255, 210, 150, ${Math.random() * 0.05})`
        ctx.fillRect(Math.random() * w, Math.random() * h, 6, 6)
      }
    }

    function salonMarbleTexture(ctx, w, h) {
      const gradient = ctx.createLinearGradient(0, 0, w, h)
      gradient.addColorStop(0, '#f3e7cf')
      gradient.addColorStop(0.5, '#e2d0b0')
      gradient.addColorStop(1, '#bda27c')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = 'rgba(120, 96, 70, 0.35)'
      ctx.lineWidth = 1.5
      for (let i = 0; i < 12; i += 1) {
        ctx.beginPath()
        ctx.moveTo(Math.random() * w, 0)
        ctx.bezierCurveTo(Math.random() * w, h * 0.3, Math.random() * w, h * 0.7, Math.random() * w, h)
        ctx.stroke()
      }
    }

    /** A soft round contact shadow, drawn once and reused by every doll. */
    function salonShadowTexture(ctx, w, h) {
      const radius = Math.min(w, h) / 2
      const gradient = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, radius)
      gradient.addColorStop(0, 'rgba(6, 4, 10, 0.55)')
      gradient.addColorStop(0.55, 'rgba(6, 4, 10, 0.25)')
      gradient.addColorStop(1, 'rgba(6, 4, 10, 0)')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, w, h)
    }

    function salonSkyTexture(ctx, w, h) {
      const gradient = ctx.createLinearGradient(0, 0, 0, h)
      gradient.addColorStop(0, '#161c33')
      gradient.addColorStop(0.42, '#2c3155')
      gradient.addColorStop(0.66, '#7a5570')
      gradient.addColorStop(0.84, '#d99a6e')
      gradient.addColorStop(1, '#f3c08a')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, w, h)
      const moonX = w * 0.68
      const moonY = h * 0.24
      const glow = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, 70)
      glow.addColorStop(0, 'rgba(255, 246, 222, 0.95)')
      glow.addColorStop(0.35, 'rgba(255, 236, 190, 0.28)')
      glow.addColorStop(1, 'rgba(255, 236, 190, 0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#fff6de'
      ctx.beginPath()
      ctx.arc(moonX, moonY, 18, 0, Math.PI * 2)
      ctx.fill()
      for (let i = 0; i < 40; i += 1) {
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.random() * 0.7})`
        ctx.fillRect(Math.random() * w, Math.random() * h * 0.5, 1.5, 1.5)
      }
      // Rooftops: a dark stepped skyline over the lower third.
      ctx.fillStyle = '#241a2c'
      ctx.beginPath()
      ctx.moveTo(0, h)
      const steps = [
        [0, 0.72], [0.12, 0.72], [0.12, 0.64], [0.2, 0.64], [0.2, 0.74], [0.34, 0.74], [0.34, 0.6],
        [0.44, 0.6], [0.44, 0.7], [0.58, 0.7], [0.58, 0.66], [0.7, 0.66], [0.7, 0.76], [0.84, 0.76],
        [0.84, 0.68], [1, 0.68], [1, 1],
      ]
      for (const [x, y] of steps) ctx.lineTo(x * w, y * h)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = 'rgba(20, 14, 26, 0.9)'
      ctx.lineWidth = 4
      for (let x = 0; x < w; x += 34) {
        ctx.beginPath()
        ctx.moveTo(x, h * 0.86)
        ctx.lineTo(x, h)
        ctx.stroke()
      }
    }

    /** Rasterise the drawn chibi figure; returns a texture once the SVG has loaded. */
    function salonFigureTexture(look, onReady) {
      const image = new Image()
      image.decoding = 'async'
      image.onload = () => {
        const texture = new THREE.Texture(image)
        texture.encoding = THREE.sRGBEncoding
        texture.needsUpdate = true
        onReady(texture)
      }
      image.src = salonFigureFigure(look)
      return null
    }

    function salonImageTexture(url, onReady) {
      const image = new Image()
      image.crossOrigin = 'anonymous'
      image.onload = () => {
        const texture = new THREE.Texture(image)
        texture.encoding = THREE.sRGBEncoding
        texture.needsUpdate = true
        onReady(texture)
      }
      image.onerror = () => onReady(null)
      image.src = url
      return null
    }

    /**
     * The dolls.
     *
     * Every guest is a real mesh doll, not a billboard: a big head, a small body, a skirt, two
     * articulated legs and arms, a hair mass, and the look's accessory. Two-step toon shading plus a
     * back-facing outline keeps the anime register; the limbs are groups so a walk cycle is three
     * rotation tweaks per frame, and the doll faces wherever it is walking.
     */
    function salonToonGradient() {
      const data = new Uint8Array([86, 158, 240])
      const texture = new THREE.DataTexture(data, 3, 1, THREE.RedFormat)
      texture.minFilter = THREE.NearestFilter
      texture.magFilter = THREE.NearestFilter
      texture.needsUpdate = true
      return texture
    }

    function salonDoll(look, gradient) {
      const skin = look.skin
      const skinShade = look.skin2 ?? skin
      const cloth = look.cloth
      const hair = look.hair
      const accent = look.accent
      const root = new THREE.Group()

      const mat = (color) => new THREE.MeshToonMaterial({ color, gradientMap: gradient })
      const ink = new THREE.MeshBasicMaterial({ color: 0x241a2e, side: THREE.BackSide })
      const add = (parent, geometry, color, x, y, z, scale) => {
        const mesh = new THREE.Mesh(geometry, mat(color))
        mesh.position.set(x, y, z)
        if (scale !== undefined) mesh.scale.set(scale[0], scale[1], scale[2])
        mesh.castShadow = true
        parent.add(mesh)
        const outline = new THREE.Mesh(geometry, ink)
        outline.position.copy(mesh.position)
        outline.scale.copy(mesh.scale).multiplyScalar(1.05)
        parent.add(outline)
        return mesh
      }

      // Legs: a group per leg so the walk swings from the hip.
      const legs = []
      for (const side of [-1, 1]) {
        const hip = new THREE.Group()
        hip.position.set(side * 0.105, 0.34, 0)
        add(hip, new THREE.CapsuleGeometry(0.072, 0.15, 3, 8), skinShade, 0, -0.15, 0)
        add(hip, new THREE.SphereGeometry(0.082, 10, 8), 0x33222a, 0, -0.31, 0.035, [1, 0.62, 1.45])
        root.add(hip)
        legs.push(hip)
      }

      // Skirt + torso.
      add(root, new THREE.CylinderGeometry(0.2, 0.34, 0.3, 16), cloth, 0, 0.52, 0)
      add(root, new THREE.CapsuleGeometry(0.165, 0.18, 4, 12), cloth, 0, 0.74, 0)
      add(root, new THREE.SphereGeometry(0.1, 10, 8), accent, 0, 0.63, -0.13, [1.5, 0.55, 0.7])

      // Arms, also groups.
      const arms = []
      for (const side of [-1, 1]) {
        const shoulder = new THREE.Group()
        shoulder.position.set(side * 0.23, 0.9, 0)
        shoulder.rotation.z = side * -0.18
        add(shoulder, new THREE.CapsuleGeometry(0.062, 0.2, 3, 8), skin, 0, -0.13, 0)
        shoulder.rotation.x = 0.08
        root.add(shoulder)
        arms.push(shoulder)
      }

      // Head group: the face lives here so it can nod.
      const head = new THREE.Group()
      head.position.set(0, 1.2, 0)
      root.add(head)
      add(head, new THREE.SphereGeometry(0.33, 20, 16), skin, 0, 0, 0, [1.04, 1, 0.97])
      // Hair: back mass + bangs + two tails.
      add(head, new THREE.SphereGeometry(0.35, 20, 16), hair, 0, 0.045, -0.04, [1.03, 1, 1])
      for (const side of [-1, 0, 1]) {
        add(head, new THREE.SphereGeometry(0.132, 12, 10), hair, side * 0.12, 0.21, 0.22, [1, 0.72, 0.5])
      }
      for (const side of [-1, 1]) {
        const tail = new THREE.Group()
        tail.position.set(side * 0.31, -0.02, -0.1)
        tail.rotation.z = side * 0.35
        add(tail, new THREE.CapsuleGeometry(0.075, 0.34, 3, 10), look.hair2 ?? hair, 0, -0.18, 0)
        head.add(tail)
      }
      // Eyes.
      const eyes = []
      for (const side of [-1, 1]) {
        const eye = new THREE.Group()
        eye.position.set(side * 0.112, -0.01, 0.30)
        add(eye, new THREE.SphereGeometry(0.058, 14, 12), 0xfffaf2, 0, 0, 0, [1, 1.12, 0.55])
        add(eye, new THREE.SphereGeometry(0.052, 14, 12), look.eye, 0, 0, 0.028, [1, 1.12, 0.5])
        add(eye, new THREE.SphereGeometry(0.026, 10, 8), 0x2a2030, 0, 0.004, 0.052, [1, 1.05, 0.5])
        add(eye, new THREE.BoxGeometry(0.082, 0.012, 0.02), 0x2a2030, 0, 0.052, 0.052)
        add(eye, new THREE.BoxGeometry(0.074, 0.011, 0.014), hair, 0, 0.098, 0.05)
        add(eye, new THREE.SphereGeometry(0.014, 8, 8), 0xffffff, side * 0.016, 0.02, 0.065)
        head.add(eye)
        eyes.push(eye)
      }
      // Blush + mouth.
      for (const side of [-1, 1]) {
        add(head, new THREE.SphereGeometry(0.045, 8, 8), 0xf39aa8, side * 0.2, -0.12, 0.27, [1, 0.55, 0.25])
      }
      add(head, new THREE.SphereGeometry(0.02, 10, 8), 0x9c4a56, 0, -0.155, 0.312, [1.5, 0.72, 0.4])

      // Accessories.
      if (look.extra === 'maid') {
        add(head, new THREE.TorusGeometry(0.2, 0.045, 8, 20), 0xfff6ee, 0, 0.28, 0.02, [1.25, 1, 1])
        const frill = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.1, 24, 1, true), mat(0xfff6ee))
        frill.position.set(0, 0.3, 0)
        frill.material.side = THREE.DoubleSide
        head.add(frill)
        add(root, new THREE.ConeGeometry(0.16, 0.5, 8), look.hair2 ?? hair, 0, 0.55, -0.36, [1, 1, 0.7])
      } else if (look.extra === 'glasses') {
        for (const side of [-1, 1]) add(head, new THREE.TorusGeometry(0.085, 0.012, 6, 18), 0x2a2030, side * 0.112, -0.01, 0.33)
      } else if (look.extra === 'laurel') {
        for (const side of [-1, 1]) add(head, new THREE.TorusGeometry(0.24, 0.02, 6, 18, Math.PI), 0xb8a15a, 0, 0.22, 0, [1, 1, 1])
      } else if (look.extra === 'beret') {
        add(head, new THREE.SphereGeometry(0.28, 16, 12), accent, 0, 0.26, -0.02, [1.05, 0.45, 1.05])
      } else if (look.extra === 'shawl') {
        add(root, new THREE.ConeGeometry(0.3, 0.26, 16, 1, true), accent, 0, 0.9, 0, [1, 1, 1])
      } else if (look.extra === 'flower') {
        add(head, new THREE.SphereGeometry(0.07, 10, 8), 0xffb7cf, -0.27, 0.2, 0.12)
      }

      root.traverse((object) => {
        if (object.isMesh === true) object.castShadow = true
      })

      return { root, legs, arms, head, eyes }
    }

    function salonStage(canvas, overlay) {
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      renderer.outputEncoding = THREE.sRGBEncoding
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = THREE.PCFSoftShadowMap

      const scene = new THREE.Scene()
      scene.background = new THREE.Color(0x120f18)
      scene.fog = new THREE.FogExp2(0x1a1526, 0.035)

      const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 60)
      camera.position.set(0, 1.7, 4.3)
      camera.lookAt(0, 1.34, -1.0)

      const clock = new THREE.Clock()
      const textureLoader = new THREE.TextureLoader()
      const anchors = new Map()
      const mirrors = new Map()
      let width = 1
      let height = 1
      let disposed = false
      let raf = 0

      const wall = new THREE.MeshStandardMaterial({ map: salonCanvasTexture([512, 512], salonPlaster), roughness: 0.92, metalness: 0 })
      const wood = new THREE.MeshStandardMaterial({ map: salonCanvasTexture([512, 256], salonWood), roughness: 0.75, metalness: 0.05 })
      const marble = new THREE.MeshStandardMaterial({ map: salonCanvasTexture([256, 256], salonMarbleTexture), roughness: 0.35, metalness: 0.08 })
      const brass = new THREE.MeshStandardMaterial({ color: 0xb98b45, roughness: 0.35, metalness: 0.75 })

      // Shell: floor, back wall, wainscot, two side walls, ceiling.
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshStandardMaterial({ map: salonCanvasTexture([512, 512], salonHerringbone), roughness: 0.7, metalness: 0.04 }))
      floor.rotation.x = -Math.PI / 2
      floor.position.set(0, 0, -1)
      floor.receiveShadow = true
      floor.material.map.repeat.set(4, 3)
      floor.material.map.wrapS = THREE.RepeatWrapping
      floor.material.map.wrapT = THREE.RepeatWrapping
      scene.add(floor)

      const back = new THREE.Mesh(new THREE.PlaneGeometry(16, 6.2), wall)
      back.position.set(0, 3.1, -4.6)
      back.receiveShadow = true
      scene.add(back)

      const wainscot = new THREE.Mesh(new THREE.PlaneGeometry(16, 1.55), wood)
      wainscot.position.set(0, 0.78, -4.58)
      wainscot.receiveShadow = true
      scene.add(wainscot)

      const sideMaterial = new THREE.MeshStandardMaterial({ color: 0x2a2130, roughness: 0.95 })
      for (const side of [-1, 1]) {
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(12, 6.2), sideMaterial)
        mesh.rotation.y = side * Math.PI / 2
        mesh.position.set(side * 8, 3.1, -0.6)
        scene.add(mesh)
      }
      const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshStandardMaterial({ color: 0x171320, roughness: 1 }))
      ceiling.rotation.x = Math.PI / 2
      ceiling.position.set(0, 6.1, -1)
      scene.add(ceiling)

      // Window onto the dusk, its frame, and the cold spill it throws into the room.
      const skyTexture = salonCanvasTexture([512, 700], salonSkyTexture)
      const windowPane = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.4), new THREE.MeshBasicMaterial({ map: skyTexture }))
      windowPane.position.set(-3.35, 2.55, -4.55)
      scene.add(windowPane)
      const frameParts = [
        // [w, h, x, y] — four rails around the 1.75 × 2.4 pane at (-3.35, 2.55).
        [2.02, 0.1, -3.35, 3.79],
        [2.02, 0.1, -3.35, 1.31],
        [0.1, 2.58, -4.24, 2.55],
        [0.1, 2.58, -2.46, 2.55],
        [0.06, 2.4, -3.35, 2.55],
        [1.75, 0.06, -3.35, 2.55],
      ]
      for (const [w, h, x, y] of frameParts) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.09), wood)
        bar.position.set(x, y, -4.5)
        scene.add(bar)
      }
      const mirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.94, 0.09), brass)
      mirrorFrame.position.set(2.2, 2.38, -4.52)
      scene.add(mirrorFrame)
      const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.76), new THREE.MeshStandardMaterial({ color: 0x8f99ad, roughness: 0.16, metalness: 0.55 }))
      mirrorGlass.position.set(2.2, 2.38, -4.46)
      scene.add(mirrorGlass)
      const consoleTop = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 0.52), marble)
      consoleTop.position.set(2.2, 1.04, -4.18)
      scene.add(consoleTop)
      const consoleBody = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.78, 0.46), wood)
      consoleBody.position.set(2.2, 0.62, -4.18)
      consoleBody.castShadow = true
      scene.add(consoleBody)
      const sill = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.34), wood)
      sill.position.set(-3.35, 1.32, -4.45)
      scene.add(sill)

      // Rug, table, chairs, props.
      const rug = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.5), new THREE.MeshStandardMaterial({ map: salonCanvasTexture([512, 340], salonRugTexture), roughness: 1 }))
      rug.rotation.x = -Math.PI / 2
      rug.position.set(0, 0.012, -0.5)
      rug.receiveShadow = true
      scene.add(rug)

      const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.1, 56), marble)
      tableTop.position.set(0, 0.82, -1.1)
      tableTop.castShadow = true
      tableTop.receiveShadow = true
      scene.add(tableTop)
      const tableRim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.025, 8, 64), brass)
      tableRim.rotation.x = Math.PI / 2
      tableRim.position.set(0, 0.87, -1.1)
      scene.add(tableRim)
      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 0.8, 24), wood)
      pedestal.position.set(0, 0.4, -1.1)
      pedestal.castShadow = true
      scene.add(pedestal)
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.07, 32), wood)
      foot.position.set(0, 0.035, -1.1)
      scene.add(foot)

      for (const side of [-1, 1]) {
        const chair = new THREE.Group()
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.46), wood)
        seat.position.y = 0.46
        seat.castShadow = true
        chair.add(seat)
        const backRest = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.52, 0.05), wood)
        backRest.position.set(0, 0.74, -0.2)
        chair.add(backRest)
        for (const [lx, lz] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.46, 8), wood)
          leg.position.set(lx, 0.23, lz)
          chair.add(leg)
        }
        chair.position.set(side * 1.15, 0, -1.75)
        chair.rotation.y = side * 0.35
        scene.add(chair)
      }

      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.1, 20), new THREE.MeshStandardMaterial({ color: 0xf6efe2, roughness: 0.5 }))
      cup.position.set(0.42, 0.92, -1.05)
      cup.castShadow = true
      scene.add(cup)
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.012, 24), new THREE.MeshStandardMaterial({ color: 0xe8dcc8, roughness: 0.6 }))
      saucer.position.set(0.42, 0.875, -1.05)
      scene.add(saucer)
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.22), new THREE.MeshStandardMaterial({ color: 0x8d2f3c, roughness: 0.7 }))
      book.position.set(-0.36, 0.89, -1.16)
      book.rotation.y = 0.4
      book.castShadow = true
      scene.add(book)
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.26, 16), new THREE.MeshStandardMaterial({ color: 0xf1e6cf, roughness: 0.6 }))
      candle.position.set(-0.02, 1.0, -1.32)
      scene.add(candle)
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffc46b }))
      flame.position.set(-0.02, 1.15, -1.32)
      scene.add(flame)

      // Chandelier: five candles on a brass hoop, the room's warm key light.
      const chandelier = new THREE.Group()
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.022, 8, 40), brass)
      hoop.rotation.x = Math.PI / 2
      chandelier.add(hoop)
      for (let i = 0; i < 5; i += 1) {
        const angle = (i / 5) * Math.PI * 2
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }))
        bulb.position.set(Math.cos(angle) * 0.42, 0.06, Math.sin(angle) * 0.42)
        chandelier.add(bulb)
      }
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.5, 8), brass)
      stem.position.y = 0.75
      chandelier.add(stem)
      chandelier.position.set(0, 2.98, -0.95)
      scene.add(chandelier)

      const key = new THREE.PointLight(0xffb877, 1.35, 11, 2)
      key.position.set(0, 3.15, -0.85)
      key.castShadow = true
      key.shadow.mapSize.set(1024, 1024)
      scene.add(key)
      const moon = new THREE.PointLight(0x7a8cff, 0.9, 9, 2)
      moon.position.set(-3.3, 2.5, -4.0)
      scene.add(moon)
      const fill = new THREE.AmbientLight(0x3b3a5e, 0.85)
      scene.add(fill)

      for (const side of [-1, 1]) {
        const sconce = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.18, 12), brass)
        sconce.position.set(side * 4.1, 2.65, -4.5)
        scene.add(sconce)
        const glow = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }))
        glow.position.set(side * 4.1, 2.78, -4.46)
        scene.add(glow)
        const light = new THREE.PointLight(0xffbd80, 0.55, 5.5, 2)
        light.position.set(side * 4.1, 2.8, -4.4)
        scene.add(light)
      }

      // Dust in the air: a slow, additive particle field so the room never feels empty.
      const dustGeometry = new THREE.BufferGeometry()
      const dustCount = 220
      const dust = new Float32Array(dustCount * 3)
      for (let i = 0; i < dustCount; i += 1) {
        dust[i * 3] = (Math.random() - 0.5) * 10
        dust[i * 3 + 1] = Math.random() * 4
        dust[i * 3 + 2] = -4.5 + Math.random() * 7
      }
      dustGeometry.setAttribute('position', new THREE.BufferAttribute(dust, 3))
      const dustPoints = new THREE.Points(dustGeometry, new THREE.PointsMaterial({ color: 0xffe6bf, size: 0.014, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }))
      scene.add(dustPoints)

      /** Everyone currently in the room: a real doll, its walk target, and the bubbles' anchor. */
      const people = new Map()
      const door = new THREE.Vector3(-2.72, 0, 0.62)
      const toon = salonToonGradient()
      const shadowTex = salonCanvasTexture([128, 128], salonShadowTexture)

      function faceAngle(fromX, fromZ, toX, toZ) {
        return Math.atan2(toX - fromX, toZ - fromZ)
      }

      /** Walk the doll along a soft curve from where it is to where it belongs. */
      function walkPath(entry, from, to, mode) {
        entry.mode = mode
        entry.walk = 0
        entry.walkFrom = new THREE.Vector3(from.x, 0, from.z)
        entry.walkTo = new THREE.Vector3(to.x, 0, to.z)
        entry.walkMid = new THREE.Vector3(
          (from.x + to.x) / 2 + (to.z > from.z ? 0.55 : -0.35),
          0,
          (from.z + to.z) / 2 + 0.3,
        )
        entry.yaw = faceAngle(from.x, from.z, to.x, to.z)
      }

      function disposePerson(entry) {
        scene.remove(entry.doll.root)
        if (entry.faceDisc !== undefined) {
          if (entry.faceDisc.material.map !== null) entry.faceDisc.material.map.dispose()
          entry.faceDisc.material.dispose()
          entry.faceDisc.geometry.dispose()
        }
        entry.doll.root.traverse((object) => {
          if (object.userData.keep === true) return
          if (object.geometry !== undefined) object.geometry.dispose()
          const material = object.material
          if (material !== undefined && material.dispose !== undefined) material.dispose()
        })
        people.delete(entry.who)
      }

      function place(who, name, seat, look, portraitUrl, host) {
        let entry = people.get(who)
        if (entry === undefined) {
          const doll = salonDoll(look, toon)
          doll.root.position.set(seat.x, seat.y ?? 0, seat.z)
          // A doll floating over the parquet reads as a sticker; the soft disc under
          // its feet is what puts it in the room.
          const shadow = new THREE.Mesh(
            new THREE.PlaneGeometry(0.86, 0.86),
            new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.9 }),
          )
          shadow.rotation.x = -Math.PI / 2
          shadow.position.y = 0.012
          shadow.userData.keep = true
          doll.root.add(shadow)
          scene.add(doll.root)
          entry = {
            who,
            name: name ?? '',
            host: host === true,
            seat,
            doll,
            talking: false,
            mode: 'enter',
            walk: 0,
            yaw: 0,
            phase: Math.random() * 6.28,
          }
          people.set(who, entry)
          if (host === true) { entry.mode = 'idle' } else { walkPath(entry, door, new THREE.Vector3(seat.x, 0, seat.z), 'enter') }
        }
        entry.seat = seat
        const stayed = (entry.doll.root.position.x - seat.x) ** 2 + (entry.doll.root.position.z - seat.z) ** 2
        if (entry.mode === 'idle' && stayed > 0.12) {
          walkPath(entry, entry.doll.root.position, new THREE.Vector3(seat.x, 0, seat.z), 'enter')
        }
        if (portraitUrl !== '' && portraitUrl !== undefined && entry.portraitUrl !== portraitUrl) {
          entry.portraitUrl = portraitUrl
          salonImageTexture(imageUrl(portraitUrl), (texture) => {
            if (texture === null || people.get(who) !== entry) {
              if (texture !== null && texture.dispose !== undefined) texture.dispose()
              return
            }
            if (entry.faceDisc !== undefined) {
              entry.doll.head.remove(entry.faceDisc)
              if (entry.faceDisc.material.map !== null) entry.faceDisc.material.map.dispose()
              entry.faceDisc.material.dispose()
              entry.faceDisc.geometry.dispose()
            }
            const disc = new THREE.Mesh(
              new THREE.CircleGeometry(0.295, 40),
              new THREE.MeshBasicMaterial({ map: texture, transparent: true }),
            )
            disc.position.set(0, -0.01, 0.335)
            entry.doll.head.add(disc)
            entry.faceDisc = disc
          })
        }
        return entry
      }

      function remove(who) {
        const entry = people.get(who)
        if (entry === undefined || entry.mode === 'leave') return
        walkPath(entry, entry.doll.root.position, door, 'leave')
      }

      /** Re-seat the room. `roster` is [{ id, name, portrait, host }], host included. */
      function sync(roster) {
        const seen = new Set()
        let guestIndex = 0
        for (const person of roster) {
          seen.add(person.id)
          const seat =
            person.host === true
              ? SALON_HOST_SEAT
              : SALON_SEATS[Math.min(guestIndex++, SALON_SEATS.length - 1)]
          place(person.id, person.name, seat, salonLookFor(person.id, person.host === true), person.portrait ?? '', person.host === true)
        }
        for (const who of [...people.keys()]) if (!seen.has(who)) remove(who)
      }

      function resize() {
        if (canvas.parentElement === null) return
        width = canvas.parentElement.clientWidth
        height = canvas.parentElement.clientHeight
        if (width === 0 || height === 0) return
        renderer.setSize(width, height, false)
        camera.aspect = width / height
        camera.updateProjectionMatrix()
      }

      const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null
      if (resizeObserver !== null && canvas.parentElement !== null) resizeObserver.observe(canvas.parentElement)
      resize()

      const projected = new THREE.Vector3()
      function tick() {
        if (disposed) return
        raf = window.requestAnimationFrame(tick)
        const dt = Math.min(clock.getDelta(), 0.05)
        const time = clock.elapsedTime

        for (const entry of [...people.values()]) {
          const doll = entry.doll
          if (entry.mode !== 'idle') {
            const duration = entry.mode === 'leave' ? 3.1 : 4.2
            entry.walk = Math.min(1, entry.walk + dt / duration)
            const t = entry.walk
            const inv = 1 - t
            const x = inv * inv * entry.walkFrom.x + 2 * inv * t * entry.walkMid.x + t * t * entry.walkTo.x
            const z = inv * inv * entry.walkFrom.z + 2 * inv * t * entry.walkMid.z + t * t * entry.walkTo.z
            doll.root.position.set(x, Math.abs(Math.sin(t * Math.PI)) * 0.015, z)
            const dx = 2 * inv * (entry.walkMid.x - entry.walkFrom.x) + 2 * t * (entry.walkTo.x - entry.walkMid.x)
            const dz = 2 * inv * (entry.walkMid.z - entry.walkFrom.z) + 2 * t * (entry.walkTo.z - entry.walkMid.z)
            if (Math.abs(dx) + Math.abs(dz) > 0.001) entry.yaw = Math.atan2(dx, dz)
            const swing = Math.sin(entry.walk * 40 + entry.phase) * 0.5
            doll.legs[0].rotation.x = swing
            doll.legs[1].rotation.x = -swing
            doll.arms[0].rotation.x = -swing * 0.65
            doll.arms[1].rotation.x = swing * 0.65
            if (t >= 1) {
              if (entry.mode === 'leave') {
                disposePerson(entry)
                continue
              }
              entry.mode = 'idle'
              doll.root.position.set(entry.seat.x, entry.seat.y ?? 0, entry.seat.z)
              entry.yaw = 0
            }
          } else {
            const phase = time + entry.phase
            doll.root.position.set(
              entry.seat.x,
              (entry.seat.y ?? 0) + Math.sin(phase * 1.4) * 0.008,
              entry.seat.z,
            )
            entry.yaw = Math.sin(phase * 0.3) * 0.07
            doll.legs[0].rotation.x *= 0.86
            doll.legs[1].rotation.x *= 0.86
            doll.arms[0].rotation.x = Math.sin(phase * 1.1) * 0.05
            doll.arms[1].rotation.x = Math.sin(phase * 1.1 + 1.7) * 0.05
            doll.head.rotation.y = Math.sin(phase * 0.45) * 0.09
            if (entry.talking === true) doll.head.rotation.x = Math.sin(time * 8) * 0.045
            else doll.head.rotation.x = Math.sin(phase * 1.2) * 0.02
          }
          doll.root.rotation.y = entry.yaw

          // Where the head is, in pixels, for a DOM speech bubble.
          projected.set(0, 1.62, 0.05)
          doll.root.localToWorld(projected)
          projected.project(camera)
          const rawX = (projected.x * 0.5 + 0.5) * width
          const rawY = (-projected.y * 0.5 + 0.5) * height
          // Keep a bubble on screen: a guest near the left edge would otherwise clip its own words.
          const x = Math.min(Math.max(rawX, 130), Math.max(130, width - 130))
          const y = Math.min(Math.max(rawY, 64), Math.max(64, height - 64))
          anchors.set(entry.who, { x, y, scale: 0.9 + 0.1 * (projected.z + 1), visible: true })
        }

        flame.position.y = 1.15 + Math.sin(time * 9) * 0.006
        key.intensity = 1.35 + Math.sin(time * 7.3) * 0.03
        dustPoints.rotation.y = time * 0.01

        for (const [who, anchor] of anchors) {
          const element = mirrors.get(who)
          if (element === undefined || element === null) continue
          element.style.transform = `translate(-50%, -100%) translate(${anchor.x.toFixed(1)}px, ${anchor.y.toFixed(1)}px) scale(${anchor.scale.toFixed(3)})`
          element.style.opacity = anchor.visible ? '1' : '0'
        }
        renderer.render(scene, camera)
      }

      /** Register the DOM node that should follow a figure's head. */
      function mirror(who, element) {
        if (element === null || element === undefined) mirrors.delete(who)
        else mirrors.set(who, element)
      }

      function setTalking(who, on) {
        for (const entry of people.values()) entry.talking = on === true && entry.who === who
      }

      raf = window.requestAnimationFrame(tick)

      return {
        sync,
        mirror,
        setTalking,
        resize,
        anchors,
        dispose() {
          disposed = true
          window.cancelAnimationFrame(raf)
          if (resizeObserver !== null) resizeObserver.disconnect()
          for (const entry of [...people.values()]) disposePerson(entry)
          scene.traverse((object) => {
            if (object.geometry !== undefined) object.geometry.dispose()
            const material = object.material
            if (material !== undefined && material.dispose !== undefined) material.dispose()
            if (material !== undefined && material.map !== undefined && material.map !== null) material.map.dispose()
          })
          renderer.dispose()
        },
      }
    }
