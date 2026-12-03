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
      { x: -1.35, y: 0.16, z: -2.4, h: 1.62 },
      { x: 1.35, y: 0.16, z: -2.4, h: 1.62 },
      { x: 0.0, y: 0.12, z: -2.45, h: 1.58 },
    ]
    const SALON_HOST_SEAT = { x: -2.85, y: 0, z: -1.5, h: 2.02 }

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
      // A kilim: wide madder-red field, cream and indigo bands, and the stepped
      // diamonds a 1920s collector would actually have on the floor.
      ctx.fillStyle = '#7a2b25'
      ctx.fillRect(0, 0, w, h)
      const bands = ['#e6d6b8', '#2b3a5a', '#b6543c']
      for (let i = 0; i < 7; i += 1) {
        ctx.fillStyle = bands[i % bands.length]
        ctx.globalAlpha = 0.55
        ctx.fillRect(0, 26 + i * 44, w, 12)
      }
      ctx.globalAlpha = 1
      ctx.strokeStyle = '#e6d6b8'
      ctx.lineWidth = 8
      ctx.strokeRect(12, 12, w - 24, h - 24)
      ctx.strokeStyle = '#2b3a5a'
      ctx.lineWidth = 3
      ctx.strokeRect(28, 28, w - 56, h - 56)
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 6; col += 1) {
          const cx = w * 0.5 + (col - 2.5) * (w / 7)
          const cy = 60 + row * (h / 4)
          ctx.fillStyle = (row + col) % 2 === 0 ? '#e6d6b8' : '#b6543c'
          ctx.beginPath()
          ctx.moveTo(cx, cy - 16)
          ctx.lineTo(cx + 18, cy)
          ctx.lineTo(cx, cy + 16)
          ctx.lineTo(cx - 18, cy)
          ctx.closePath()
          ctx.fill()
        }
      }
      for (let i = 0; i < 400; i += 1) {
        ctx.fillStyle = `rgba(30, 18, 12, ${Math.random() * 0.06})`
        ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3)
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

    /** The anime face, painted once per look: transparent canvas laid over the head. */
    function salonFaceTexture(look) {
      return salonCanvasTexture([512, 512], (ctx, w, h) => {
        const cx = w / 2
        const eyeY = h * 0.5
        const eyeX = w * 0.17
        for (const side of [-1, 1]) {
          const x = cx + side * eyeX
          ctx.fillStyle = 'rgba(255,253,251,0.99)'
          ctx.beginPath()
          ctx.ellipse(x, eyeY, 58, 66, 0, 0, Math.PI * 2)
          ctx.fill()
          ctx.strokeStyle = 'rgba(40,40,68,0.9)'
          ctx.lineWidth = 7
          ctx.stroke()
          const grad = ctx.createRadialGradient(x, eyeY + 16, 4, x, eyeY + 12, 54)
          grad.addColorStop(0, '#9fd0ff')
          grad.addColorStop(0.45, look.eye)
          grad.addColorStop(1, '#16306a')
          ctx.fillStyle = grad
          ctx.beginPath()
          ctx.ellipse(x, eyeY + 10, 46, 54, 0, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = 'rgba(10,20,44,0.9)'
          ctx.beginPath()
          ctx.ellipse(x, eyeY + 16, 21, 26, 0, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = 'rgba(255,255,255,0.97)'
          ctx.beginPath()
          ctx.ellipse(x - 14, eyeY - 18, 14, 16, -0.4, 0, Math.PI * 2)
          ctx.fill()
          ctx.beginPath()
          ctx.ellipse(x + 16, eyeY + 30, 7, 8, 0, 0, Math.PI * 2)
          ctx.fill()
          ctx.strokeStyle = 'rgba(60,54,88,0.7)'
          ctx.lineWidth = 8
          ctx.lineCap = 'round'
          ctx.beginPath()
          ctx.moveTo(x - 34, eyeY - 80)
          ctx.quadraticCurveTo(x, eyeY - 94, x + 34, eyeY - 78)
          ctx.stroke()
        }
        for (const side of [-1, 1]) {
          const g = ctx.createRadialGradient(cx + side * 118, h * 0.68, 4, cx + side * 118, h * 0.68, 44)
          g.addColorStop(0, 'rgba(255,140,158,0.5)')
          g.addColorStop(1, 'rgba(255,140,158,0)')
          ctx.fillStyle = g
          ctx.fillRect(cx + side * 118 - 48, h * 0.68 - 48, 96, 96)
        }
        ctx.strokeStyle = 'rgba(158,62,78,0.85)'
        ctx.lineWidth = 7
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(cx - 22, h * 0.74)
        ctx.quadraticCurveTo(cx, h * 0.79, cx + 22, h * 0.74)
        ctx.stroke()
      })
    }

    function salonTube(points, radius, material, segments = 28) {
      const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])))
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, 8, false), material)
      mesh.castShadow = true
      return mesh
    }

    /** The chibi doll: painted face, swept hair, maid dress, whale tail. */
    function salonDoll(look, gradient) {
      const skinMat = new THREE.MeshStandardMaterial({ color: look.skin, roughness: 0.72 })
      const skinShade = new THREE.MeshStandardMaterial({ color: look.skin2, roughness: 0.8 })
      const hairMat = new THREE.MeshStandardMaterial({ color: look.hair, roughness: 0.55, metalness: 0.05 })
      const hairLight = new THREE.MeshStandardMaterial({ color: look.hair2, roughness: 0.5 })
      const clothMat = new THREE.MeshStandardMaterial({ color: look.cloth, roughness: 0.85 })
      const accentMat = new THREE.MeshStandardMaterial({ color: look.accent, roughness: 0.6 })
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfdf8f0, roughness: 0.75 })
      const toon = (material) => {
        material.gradientMap = gradient
        material.flatShading = false
        return material
      }
      const root = new THREE.Group()
      const add = (parent, mesh) => {
        const shell = new THREE.Mesh(mesh.geometry, mesh.material)
        shell.position.copy(mesh.position)
        shell.quaternion.copy(mesh.quaternion)
        shell.scale.copy(mesh.scale)
        shell.scale.multiplyScalar(1.055)
        shell.material = new THREE.MeshBasicMaterial({ color: 0x241d33, side: THREE.BackSide })
        parent.add(shell)
        parent.add(mesh)
        return mesh
      }

      // legs and shoes
      const legs = []
      for (const side of [-1, 1]) {
        const pivot = new THREE.Group()
        pivot.position.set(side * 0.11, 0.38, 0)
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.17, 6, 10), toon(skinMat))
        leg.position.y = -0.12
        leg.castShadow = true
        add(pivot, leg)
        const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), toon(new THREE.MeshStandardMaterial({ color: 0x30222c, roughness: 0.5 })))
        shoe.scale.set(1, 0.6, 1.5)
        shoe.position.set(0, -0.29, 0.03)
        add(pivot, shoe)
        root.add(pivot)
        legs.push(pivot)
      }

      // dress: skirt shell + white apron + puffed sleeves
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.37, 0.34, 22, 1, true), toon(clothMat))
      skirt.position.y = 0.57
      skirt.castShadow = true
      add(root, skirt)
      const apron = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.3), new THREE.MeshStandardMaterial({ color: 0xfdfaf3, roughness: 0.8, side: THREE.DoubleSide }))
      apron.position.set(0, 0.55, 0.255)
      root.add(apron)
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.16, 8, 16), toon(clothMat))
      torso.position.y = 0.82
      torso.castShadow = true
      add(root, torso)
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 8, 20), whiteMat)
      collar.rotation.x = Math.PI / 2
      collar.position.y = 0.94
      root.add(collar)
      const button = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), accentMat)
      button.position.set(0, 0.86, 0.175)
      root.add(button)
      const arms = []
      for (const side of [-1, 1]) {
        const shoulder = new THREE.Group()
        shoulder.position.set(side * 0.23, 0.9, 0)
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), toon(clothMat))
        puff.position.y = -0.04
        add(shoulder, puff)
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.16, 6, 10), toon(skinMat))
        arm.position.set(0, -0.17, 0)
        add(shoulder, arm)
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), toon(skinMat))
        hand.position.set(0, -0.28, 0)
        add(shoulder, hand)
        root.add(shoulder)
        arms.push(shoulder)
      }

      // head, face decal, hair
      const head = new THREE.Group()
      head.position.y = 1.2
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.33, 32, 24), toon(skinMat))
      skull.scale.set(1.03, 1, 0.98)
      skull.castShadow = true
      add(head, skull)
      const faceMat = new THREE.MeshBasicMaterial({ map: salonFaceTexture(look), transparent: true, depthWrite: false })
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), faceMat)
      face.position.set(0, 0.015, 0.312)
      head.add(face)
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.37, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), toon(hairMat))
      cap.position.set(0, 0.03, -0.02)
      add(head, cap)
      for (const side of [-1, 1]) {
        add(head, salonTube([[side * 0.2, 0.18, 0.2], [side * 0.1, 0.05, 0.31], [side * 0.02, 0.14, 0.33]], 0.075, hairLight, 16))
        add(head, salonTube([[side * 0.26, 0.06, 0.14], [side * 0.3, -0.24, 0.16], [side * 0.33, -0.5, 0.06]], 0.085, hairMat, 22))
        add(head, salonTube([[side * 0.3, -0.02, -0.02], [side * 0.44, -0.3, -0.06], [side * 0.4, -0.62, -0.12], [side * 0.28, -0.86, -0.04]], 0.1, hairMat, 26))
        add(head, salonTube([[side * 0.38, -0.2, -0.06], [side * 0.5, -0.52, -0.1], [side * 0.36, -0.78, -0.16]], 0.06, hairLight, 20))
      }
      // the whale tail: a curved blue tail out of the lower back, ending in two flukes
      const whale = new THREE.Group()
      const tailSpine = salonTube([[0, 0.4, -0.16], [0.02, 0.28, -0.4], [0.06, 0.44, -0.62], [0.08, 0.66, -0.72]], 0.055, hairMat, 24)
      whale.add(tailSpine)
      for (const side of [-1, 1]) {
        const fluke = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.3, 10), hairLight)
        fluke.position.set(0.08 + side * 0.12, 0.74, -0.78)
        fluke.rotation.z = side * 0.9
        fluke.rotation.x = -0.4
        fluke.scale.set(1, 1, 0.45)
        whale.add(fluke)
      }
      root.add(whale)

      // whale tail clip on the crown
      const tail = new THREE.Group()
      tail.position.set(0.22, 0.3, -0.06)
      tail.rotation.z = -0.5
      const tailBase = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 12), hairMat)
      tailBase.position.y = 0.06
      tail.add(tailBase)
      for (const side of [-1, 1]) {
        const fin = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), hairLight)
        fin.scale.set(1.5, 0.4, 0.5)
        fin.position.set(side * 0.06, 0.16, 0)
        fin.rotation.z = side * 0.5
        tail.add(fin)
      }
      head.add(tail)
      // maid headband with lace
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.026, 8, 26, Math.PI), whiteMat)
      band.rotation.set(Math.PI / 2, 0, 0)
      band.position.set(0, 0.16, -0.02)
      head.add(band)
      for (let i = 0; i < 9; i += 1) {
        const angle = Math.PI * (0.08 + i * 0.105)
        const lace = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), whiteMat)
        lace.position.set(Math.cos(angle) * 0.3, 0.17, -Math.sin(angle) * 0.3)
        head.add(lace)
      }

      if (look.extra === 'glasses') {
        for (const side of [-1, 1]) {
          const lens = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.012, 8, 20), brassWire())
          lens.position.set(side * 0.115, -0.005, 0.31)
          head.add(lens)
        }
      }
      if (look.extra === 'beret') {
        const beret = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), clothMat)
        beret.scale.set(1.05, 0.42, 1.05)
        beret.position.set(-0.05, 0.24, -0.04)
        head.add(beret)
      }
      if (look.extra === 'laurel') {
        for (let i = 0; i < 6; i += 1) {
          const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshStandardMaterial({ color: 0x9aa96a, roughness: 0.7 }))
          leaf.scale.set(1.8, 0.5, 0.6)
          const angle = Math.PI * (0.1 + i * 0.14)
          leaf.position.set(Math.cos(angle) * 0.31, 0.24, -Math.sin(angle) * 0.3)
          leaf.rotation.z = angle - Math.PI / 2
          head.add(leaf)
        }
      }
      if (look.extra === 'shawl') {
        const shawl = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.34, 18, 1, true), toon(new THREE.MeshStandardMaterial({ color: look.accent, roughness: 0.9, side: THREE.DoubleSide })))
        shawl.position.y = 0.86
        root.add(shawl)
      }
      if (look.extra === 'flower') {
        const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffd6ea, roughness: 0.6 }))
        bloom.position.set(0.27, 0.19, 0.16)
        head.add(bloom)
      }

      root.add(head)
      return { root, legs, arms, head, face }
    }

    function brassWire() {
      return new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.35, metalness: 0.7 })
    }

    function salonStage(canvas, overlay) {
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      renderer.outputEncoding = THREE.sRGBEncoding
      // Filmic response: the reference room is lit by a handful of warm sources with
      // deep shadows, and a linear ramp blows the highlights out immediately.
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.12
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = THREE.PCFSoftShadowMap

      const scene = new THREE.Scene()
      scene.background = new THREE.Color(0x1b1412)
      scene.fog = new THREE.FogExp2(0x2a1e18, 0.024)

      // A hand-made equirectangular environment: brass, chrome and the glass top need
      // something to reflect, and the vendor bundle has no RoomEnvironment. Three warm
      // blobs (window, sconce, lamp) over a dark walnut-and-plaster gradient is enough
      // to give the metals a 1920s sheen without a texture download.
      const envCanvas = document.createElement('canvas')
      envCanvas.width = 512
      envCanvas.height = 256
      const envCtx = envCanvas.getContext('2d')
      const envGrad = envCtx.createLinearGradient(0, 0, 0, 256)
      envGrad.addColorStop(0, '#241a14')
      envGrad.addColorStop(0.32, '#6b4a2e')
      envGrad.addColorStop(0.52, '#d9ae74')
      envGrad.addColorStop(0.72, '#3a2a1e')
      envGrad.addColorStop(1, '#120e0c')
      envCtx.fillStyle = envGrad
      envCtx.fillRect(0, 0, 512, 256)
      for (const [x, y, r, color] of [[130, 96, 54, 'rgba(255,214,150,0.85)'], [300, 70, 40, 'rgba(255,190,120,0.55)'], [420, 120, 30, 'rgba(255,170,110,0.35)']]) {
        const glow = envCtx.createRadialGradient(x, y, 0, x, y, r)
        glow.addColorStop(0, color)
        glow.addColorStop(1, 'rgba(0,0,0,0)')
        envCtx.fillStyle = glow
        envCtx.fillRect(x - r, y - r, r * 2, r * 2)
      }
      const envTexture = new THREE.CanvasTexture(envCanvas)
      envTexture.mapping = THREE.EquirectangularReflectionMapping
      scene.environment = envTexture

      // Cool fill from the window, opposite the chandelier's warm key: without it the
      // far corner of the room goes flat brown once ACES rolls the highlights off.
      const windowFill = new THREE.PointLight(0x8fa0ff, 0.5, 9, 2)
      windowFill.position.set(-3.2, 2.3, -3.7)
      scene.add(windowFill)

      const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 60)
      camera.position.set(0, 1.7, 4.3)
      camera.lookAt(0, 1.34, -1.0)

      // The room is a real space, so it can be looked around: drag to orbit,
      // wheel to zoom, two fingers (or shift-drag) to pan. The target is kept
      // inside the room, otherwise panning could put the camera under the floor.
      const controls = new OrbitControls(camera, canvas)
      controls.target.set(0, 1.3, -0.9)
      controls.enableDamping = true
      controls.dampingFactor = 0.075
      controls.screenSpacePanning = true
      controls.rotateSpeed = 0.7
      controls.zoomSpeed = 0.9
      controls.panSpeed = 0.7
      controls.minDistance = 1.6
      controls.maxDistance = 6.2
      controls.minPolarAngle = 0.58
      controls.maxPolarAngle = Math.PI * 0.53
      controls.update()

      const clock = new THREE.Clock()
      const textureLoader = new THREE.TextureLoader()
      const anchors = new Map()
      const mirrors = new Map()
      let width = 1
      let height = 1
      let disposed = false
      let raf = 0

      const wall = new THREE.MeshStandardMaterial({ map: salonCanvasTexture([512, 512], salonPlaster), color: 0x6a4526, roughness: 0.92, metalness: 0 })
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

      // Panelling: the reference wall is one continuous walnut surface broken by tall
      // recessed panels with a moulded frame, not a painted plaster wall.
      const panelWood = new THREE.MeshStandardMaterial({ color: 0x3d2817, roughness: 0.72, metalness: 0.02 })
      const panelInner = new THREE.MeshStandardMaterial({ color: 0x4a2f1b, roughness: 0.8 })
      const panelRail = new THREE.MeshStandardMaterial({ color: 0x6a4425, roughness: 0.55, metalness: 0.08 })
      for (const px of [-5.4, -1.95, 1.6, 5.05]) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 4.1, 0.16), panelRail)
        frame.position.set(px, 3.15, -4.54)
        frame.castShadow = true
        scene.add(frame)
        const inset = new THREE.Mesh(new THREE.BoxGeometry(2.16, 3.76, 0.1), panelInner)
        inset.position.set(px, 3.15, -4.5)
        scene.add(inset)
        const arch = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.07, 8, 40, Math.PI), panelRail)
        arch.position.set(px, 5.0, -4.46)
        scene.add(arch)
      }

      const sideMaterial = new THREE.MeshStandardMaterial({ color: 0x4a3528, roughness: 0.95, side: THREE.DoubleSide })
      for (const side of [-1, 1]) {
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(12, 6.2), sideMaterial)
        mesh.rotation.y = side * Math.PI / 2
        mesh.position.set(side * 8, 3.1, -0.6)
        scene.add(mesh)
      }
      const front = new THREE.Mesh(new THREE.PlaneGeometry(16, 6.2), new THREE.MeshStandardMaterial({ color: 0x3a2c22, roughness: 0.95, side: THREE.DoubleSide }))
      front.position.set(0, 3.1, 7.4)
      scene.add(front)
      const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshStandardMaterial({ color: 0x2b2226, roughness: 1, side: THREE.DoubleSide }))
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
      const mirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 2.34, 0.12), brass)
      mirrorFrame.position.set(2.2, 2.5, -4.52)
      scene.add(mirrorFrame)
      // Bevel: a second, slightly smaller gilt rail so the mirror reads as a cut edge
      // rather than a flat plate.
      const mirrorBevel = new THREE.Mesh(
        new THREE.BoxGeometry(1.58, 2.2, 0.04),
        new THREE.MeshStandardMaterial({ color: 0xcaa14a, metalness: 0.85, roughness: 0.32 }),
      )
      mirrorBevel.position.set(2.2, 2.5, -4.58)
      scene.add(mirrorBevel)
      const mirrorGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(1.44, 2.06),
        new THREE.MeshStandardMaterial({ color: 0x9aa4b8, roughness: 0.05, metalness: 0.9 }),
      )
      mirrorGlass.position.set(2.2, 2.5, -4.44)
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

      const glass = new THREE.MeshPhysicalMaterial({
        color: 0xd8e4e0,
        roughness: 0.06,
        metalness: 0,
        transparent: true,
        opacity: 0.32,
        transmission: 0.75,
        thickness: 0.06,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
      })
      const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.06, 56), glass)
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

      // A 1920s literary salon: gilded boiserie, a bookcase, a marble hearth with its mirror,
      // velvet seating and one warm lamp. The gold-brown wall follows the Midnight in Paris sets.
      const gold = new THREE.MeshStandardMaterial({ color: 0xa9884e, roughness: 0.42, metalness: 0.55 })
      const velvet = new THREE.MeshStandardMaterial({ color: 0x8a2c25, roughness: 0.92 })
      const velvetDark = new THREE.MeshStandardMaterial({ color: 0x6d201c, roughness: 0.95 })
      // Two rose velvet tub chairs, the curved pair in the reference: a half-torus back
      // over a round seat, on four splayed dark wood legs.
      const rose = new THREE.MeshStandardMaterial({ color: 0xb96a5e, roughness: 0.86 })
      const darkWood = new THREE.MeshStandardMaterial({ color: 0x2a1710, roughness: 0.6 })
      for (const side of [-1, 1]) {
        const tub = new THREE.Group()
        const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 0.14, 28), rose)
        seat.position.y = 0.5
        seat.castShadow = true
        tub.add(seat)
        const back = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.11, 12, 30, Math.PI), rose)
        back.position.set(0, 0.52, 0)
        back.rotation.z = Math.PI
        back.castShadow = true
        tub.add(back)
        for (const [lx, lz] of [[-0.22, -0.18], [0.22, -0.18], [-0.22, 0.18], [0.22, 0.18]]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.5, 8), darkWood)
          leg.position.set(lx, 0.25, lz)
          leg.rotation.z = lx * 0.18
          leg.rotation.x = -lz * 0.18
          tub.add(leg)
        }
        tub.position.set(side * 1.95, 0, -0.25)
        tub.rotation.y = side * -0.35
        scene.add(tub)
      }
      // Chrome arc floor lamp: a quarter-circle tube from a marble foot to a half-dome shade.
      const chrome = new THREE.MeshStandardMaterial({ color: 0xd6dde4, metalness: 1, roughness: 0.16 })
      const arcPoints = []
      for (let i = 0; i <= 16; i += 1) {
        const a = (i / 16) * (Math.PI / 2)
        arcPoints.push(new THREE.Vector3(Math.sin(a) * 1.35, Math.cos(a) * 2.1, 0))
      }
      const arc = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPoints), 40, 0.028, 8, false),
        chrome,
      )
      arc.position.set(-4.7, 0.04, -1.35)
      scene.add(arc)
      const lampFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.06, 24), chrome)
      lampFoot.position.set(-4.7, 0.03, -1.35)
      scene.add(lampFoot)
      const lampShade = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0xf6efdf, roughness: 0.5, side: THREE.DoubleSide, emissive: 0xffe8be, emissiveIntensity: 0.35 }),
      )
      lampShade.rotation.z = Math.PI / 2
      lampShade.position.set(-3.35, 2.14, -1.35)
      scene.add(lampShade)
      const arcLight = new THREE.PointLight(0xffd9a0, 4.5, 5.5, 2)
      arcLight.position.set(-3.35, 2.0, -1.35)
      scene.add(arcLight)
      const cream = new THREE.MeshStandardMaterial({ color: 0xf3e7cf, roughness: 0.95, transparent: true, opacity: 0.42, side: THREE.DoubleSide })

      // bookcase on the right
      const shelf = new THREE.Group()
      const carcass = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.0, 0.42), wood)
      carcass.position.set(0, 1.5, 0)
      carcass.castShadow = true
      shelf.add(carcass)
      const bookColors = [0x6b2f2a, 0x2f4a3a, 0x3a3a5e, 0x7a5a2a, 0x4a2a3a, 0x5a4a30]
      for (let row = 0; row < 5; row += 1) {
        for (let b = 0; b < 11; b += 1) {
          const bh = 0.2 + ((row * 7 + b * 3) % 5) * 0.02
          const bookMesh = new THREE.Mesh(new THREE.BoxGeometry(0.055, bh, 0.24), new THREE.MeshStandardMaterial({ color: bookColors[(row + b) % 6], roughness: 0.8 }))
          bookMesh.position.set(-0.98 + b * 0.19, 0.42 + row * 0.56 + bh / 2, 0.12)
          shelf.add(bookMesh)
        }
      }
      shelf.position.set(4.65, 0, -4.35)
      scene.add(shelf)

      // marble hearth with a gilt mirror above it
      const hearth = new THREE.Group()
      const surround = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.26, 0.26), new THREE.MeshStandardMaterial({ color: 0x8a6f4a, roughness: 0.45, metalness: 0.2 }))
      surround.position.y = 0.63
      hearth.add(surround)
      const opening = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.86, 0.06), new THREE.MeshBasicMaterial({ color: 0x120b0a }))
      opening.position.set(0, 0.5, 0.15)
      hearth.add(opening)
      const fire = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.42), new THREE.MeshBasicMaterial({ color: 0xff9a3c }))
      fire.position.set(0, 0.32, 0.18)
      hearth.add(fire)
      const mantel = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.42), marble)
      mantel.position.y = 1.3
      hearth.add(mantel)
      for (const side of [-1, 1]) {
        const cand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8), new THREE.MeshStandardMaterial({ color: 0xf2e6cf, roughness: 0.8 }))
        cand.position.set(side * 0.78, 1.44, 0.02)
        hearth.add(cand)
      }
      const hearthMirror = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.9, 0.06), gold)
      hearthMirror.position.set(0, 2.55, -0.06)
      hearth.add(hearthMirror)
      const hearthGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.7), new THREE.MeshStandardMaterial({ color: 0x9aa3b4, roughness: 0.12, metalness: 0.7 }))
      hearthGlass.position.set(0, 2.55, 0.0)
      hearth.add(hearthGlass)
      hearth.position.set(0.95, 0, -4.42)
      scene.add(hearth)

      // velvet settee and two armchairs around the table
      const settee = new THREE.Group()
      const setteeBase = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.34, 0.72), velvet)
      setteeBase.position.y = 0.42
      settee.add(setteeBase)
      const setteeBack = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.86, 0.16), velvet)
      setteeBack.position.set(0, 0.82, -0.28)
      settee.add(setteeBack)
      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 12), velvetDark)
        arm.rotation.x = Math.PI / 2
        arm.position.set(side * 0.8, 0.62, 0)
        settee.add(arm)
      }
      for (const [x, z] of [[-0.72, -0.24], [0.72, -0.24], [-0.72, 0.24], [0.72, 0.24]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 8), wood)
        leg.position.set(x, 0.13, z)
        settee.add(leg)
      }
      settee.position.set(3.85, 0, -2.35)
      settee.rotation.y = -1.15
      scene.add(settee)

      // a low side table with a warm lamp, a plant, sheer curtains, two paintings
      const sideTable = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 24), wood)
      sideTable.position.set(4.55, 0.66, -1.6)
      scene.add(sideTable)
      const sideStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, 0.62, 12), wood)
      sideStem.position.set(4.55, 0.33, -1.6)
      scene.add(sideStem)
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.32, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xf6d9a8, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x6a3f14, emissiveIntensity: 0.6 }))
      shade.position.set(4.55, 0.98, -1.6)
      scene.add(shade)
      const sideLight = new THREE.PointLight(0xffb877, 0.7, 7)
      sideLight.position.set(4.55, 1.0, -1.6)
      scene.add(sideLight)

      const plant = new THREE.Group()
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.34, 14), new THREE.MeshStandardMaterial({ color: 0x8a4a34, roughness: 0.9 }))
      pot.position.y = 0.17
      plant.add(pot)
      for (let i = 0; i < 8; i += 1) {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.7 + (i % 3) * 0.16, 6), new THREE.MeshStandardMaterial({ color: 0x2f5a3a, roughness: 0.85 }))
        leaf.position.set(Math.cos(i) * 0.1, 0.62, Math.sin(i) * 0.1)
        leaf.rotation.z = Math.cos(i * 1.7) * 0.5
        leaf.rotation.x = Math.sin(i * 1.3) * 0.4
        plant.add(leaf)
      }
      plant.position.set(-5.15, 0, -3.5)
      scene.add(plant)

      for (const [x, y, w, h] of [[-1.2, 2.5, 0.9, 1.2], [1.6, 2.2, 1.1, 0.8]]) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.06), gold)
        frame.position.set(x, y, -4.54)
        scene.add(frame)
        const canvasMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: 0x4a3f52, roughness: 0.9 }))
        canvasMesh.position.set(x, y, -4.5)
        scene.add(canvasMesh)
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
        // Crystal drops under each candle: a facet and a pendant, the thing that reads
        // as "crystal chandelier" at a glance even from across the room.
        const facet = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.035, 0),
          new THREE.MeshStandardMaterial({ color: 0xe8f2ff, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.75 }),
        )
        facet.position.set(Math.cos(angle) * 0.36, -0.09, Math.sin(angle) * 0.36)
        chandelier.add(facet)
        const drop = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.022, 0),
          new THREE.MeshStandardMaterial({ color: 0xdfeaff, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.7 }),
        )
        drop.position.set(Math.cos(angle) * 0.3, -0.22, Math.sin(angle) * 0.3)
        chandelier.add(drop)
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

      // The host is the community's VRM model when it is installed, and the built-in
      // doll when it is not. The file lives outside the note assets (33 MB), so it is
      // fetched once from the plugin's own read-only route.
      let hostVrm = null
      let hostVrmGroup = null
      const hostBone = new THREE.Vector3()
      const vrmLoader = new GLTFLoader()
      vrmLoader.register((parser) => new VRMLoaderPlugin(parser))
      // Guests borrow a face from whatever else is in `<vault>/models/`: the same
      // downloader a maintainer already runs, no separate pack. Each guest keeps its
      // own VRM instance (bones cannot be shared), the buffer is cached per file.
      let guestFiles = []
      const vrmBuffers = new Map()
      fetch(`${API}/salon/models`)
        .then((response) => (response.ok ? response.json() : null))
        .then((data) => {
          if (data === null || disposed) return
          guestFiles = (data.models ?? [])
            .map((model) => String(model.name))
            .filter((name) => name !== 'deepseek-chan.vrm')
        })
        .catch(() => {
          /* no list: guests stay dolls */
        })
      const poseArms = (vrm) => {
        const pose = {
          leftUpperArm: -1.12,
          rightUpperArm: 1.12,
          leftLowerArm: -0.2,
          rightLowerArm: 0.2,
        }
        for (const [boneName, angle] of Object.entries(pose)) {
          const node = vrm.humanoid.getNormalizedBoneNode(boneName)
          if (node !== null && node !== undefined) node.rotation.z = angle
        }
      }
      const fitVrm = (vrm, height = 1.98) => {
        const bounds = new THREE.Box3().setFromObject(vrm.scene)
        const size = bounds.getSize(new THREE.Vector3())
        const scale = height / Math.max(0.1, size.y)
        vrm.scene.scale.setScalar(scale)
        vrm.scene.traverse((object) => {
          object.frustumCulled = false
          if (object.isMesh === true) object.castShadow = true
        })
      }
      fetch(`${API}/salon/model`)
        .then((response) => (response.ok ? response.arrayBuffer() : null))
        .then((buffer) => {
          if (buffer === null || disposed) return
          vrmLoader.parse(
            buffer,
            '',
            (gltf) => {
              const vrm = gltf.userData?.vrm
              if (vrm === undefined || disposed) return
              VRMUtils.rotateVRM0(vrm)
              // VRM rest pose is a T-pose; drop the arms into a relaxed A-pose so she
              // stands at the table like a person instead of a mannequin.
              const pose = {
                leftUpperArm: -1.12,
                rightUpperArm: 1.12,
                leftLowerArm: -0.2,
                rightLowerArm: 0.2,
              }
              for (const [boneName, angle] of Object.entries(pose)) {
                const node = vrm.humanoid.getNormalizedBoneNode(boneName)
                if (node !== null && node !== undefined) node.rotation.z = angle
              }
              fitVrm(vrm)
              hostVrmGroup = new THREE.Group()
              hostVrmGroup.add(vrm.scene)
              hostVrmGroup.position.set(SALON_HOST_SEAT.x, SALON_HOST_SEAT.y ?? 0, SALON_HOST_SEAT.z)
              scene.add(hostVrmGroup)
              hostVrm = vrm
              const host = people.get('host')
              if (host !== undefined) host.doll.root.visible = false
            },
            (error) => console.warn('[salon] vrm parse failed', error),
          )
        })
        .catch(() => {
          /* no model installed: the doll stays */
        })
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
        if (entry.vrm !== undefined && entry.vrm !== null) {
          try {
            VRMUtils.deepDispose(entry.vrm.scene)
          } catch {
            /* already gone */
          }
          if (entry.vrmGroup !== undefined) scene.remove(entry.vrmGroup)
          entry.vrm = null
          entry.vrmGroup = undefined
        }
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
          // No procedural doll exists any more. The entry still owns an empty group,
          // because walking, anchoring and shadows are expressed against `doll.root` —
          // but nothing is ever drawn inside it. Only VRMs are visible, and if a guest
          // has no model its chair simply stays empty.
          // The limb stubs keep the walk/idle animation code working (it writes to
          // `doll.legs[i].rotation`), but they are never added to the scene.
          const doll = {
            root: new THREE.Group(),
            head: new THREE.Object3D(),
            legs: [new THREE.Object3D(), new THREE.Object3D()],
            arms: [new THREE.Object3D(), new THREE.Object3D()],
          }
          doll.root.position.set(seat.x, seat.y ?? 0, seat.z)
          doll.root.visible = false
          doll.head.position.set(0, 1.55, 0)
          doll.root.add(doll.head)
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

      /** Give a guest one of the other models in the folder, if any are there. */
      function dressGuest(who, entry, seat) {
        if (guestFiles.length === 0) return
        const file = guestFiles[salonHue(who) % guestFiles.length]
        entry.doll.root.visible = false
        entry.mode = 'idle'
        const load = async () => {
          let buffer = vrmBuffers.get(file)
          if (buffer === undefined) {
            const response = await fetch(`${API}/salon/model?name=${encodeURIComponent(file)}`)
            if (response.ok === false) throw new Error(`model ${file}`)
            buffer = await response.arrayBuffer()
            vrmBuffers.set(file, buffer)
          }
          const gltf = await new Promise((resolve, reject) => vrmLoader.parse(buffer.slice(0), '', resolve, reject))
          if (disposed || people.get(who) !== entry) return
          const vrm = gltf.userData?.vrm
          if (vrm === undefined) return
          VRMUtils.rotateVRM0(vrm)
          poseArms(vrm)
          fitVrm(vrm)
          const group = new THREE.Group()
          group.add(vrm.scene)
          group.position.set(seat.x, seat.y ?? 0, seat.z)
          // Guests face the table (which is behind them relative to the door), so turn
          // the model to look toward -z, and the host already faces that way.
          group.rotation.y = file === 'deepseek-chan.vrm' ? 0 : Math.PI
          scene.add(group)
          entry.vrm = vrm
          entry.vrmGroup = group
          entry.doll.root.visible = false
        }
        load().catch((error) => console.warn('[salon] guest vrm failed', file, error))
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
          if (person.host !== true) {
            const entry = people.get(person.id)
            if (entry !== undefined && entry.vrm === undefined && guestFiles.length > 0) {
              dressGuest(person.id, entry, seat)
            }
          }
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
      // One bad frame must never kill the room: an exception inside the loop used to
      // stop requestAnimationFrame for good, which looked exactly like "the salon does
      // not load" — an empty canvas with the hint still painted on top of it.
      function tick() {
        if (disposed) return
        raf = window.requestAnimationFrame(tick)
        try {
          step()
        } catch (error) {
          console.error('[salon] a frame threw; the room keeps running', error)
        } finally {
          // Even a broken animation frame still draws the room as it stands: a blank
          // canvas is indistinguishable from "the salon failed to load".
          if (disposed === false) renderer.render(scene, camera)
        }
      }

      function step() {
        const dt = Math.min(clock.getDelta(), 0.05)
        const time = clock.elapsedTime

        for (const entry of [...people.values()]) {
          const doll = entry.doll
          if (entry.host === true && hostVrm !== null) {
            // The VRM brings its own rig: sway the neck and chest, blink, and let the
            // model's own update() apply the pose before the bubble anchor is read.
            doll.root.visible = false
            const phase = time + entry.phase
            const head = hostVrm.humanoid.getNormalizedBoneNode('head')
            if (head !== null && head !== undefined) {
              head.rotation.y = Math.sin(phase * 0.5) * 0.14
              head.rotation.x = Math.sin(phase * 1.2) * 0.025 + (entry.talking === true ? Math.sin(time * 8) * 0.04 : 0)
            }
            const chest = hostVrm.humanoid.getNormalizedBoneNode('chest')
            if (chest !== null && chest !== undefined) chest.rotation.x = Math.sin(phase * 1.1) * 0.02
            const expressions = hostVrm.expressionManager
            if (expressions !== null && expressions !== undefined) {
              try {
                expressions.setValue('blink', Math.sin(time * 1.4) > 0.985 ? 1 : 0)
                if (entry.talking === true) expressions.setValue('aa', (Math.sin(time * 9) * 0.5 + 0.5) * 0.55)
              } catch {
                /* a model may not carry these expressions */
              }
            }
            hostVrm.update(dt)
            const bone = hostVrm.humanoid.getNormalizedBoneNode('head')
            if (bone !== null && bone !== undefined) {
              bone.getWorldPosition(hostBone)
              projected.copy(hostBone)
              projected.y += 0.24
              projected.project(camera)
              const rawX = (projected.x * 0.5 + 0.5) * width
              const rawY = (-projected.y * 0.5 + 0.5) * height
              const x = Math.min(Math.max(rawX, 130), Math.max(130, width - 130))
              const y = Math.min(Math.max(rawY, 64), Math.max(64, height - 64))
              anchors.set(entry.who, { x, y, scale: 0.95, visible: true })
            }
            continue
          }
          if (entry.vrm !== undefined && entry.vrm !== null) {
            const guestVrm = entry.vrm
            const phase = time + entry.phase
            const chest = guestVrm.humanoid.getNormalizedBoneNode('chest')
            if (chest !== null && chest !== undefined) chest.rotation.x = Math.sin(phase * 1.1) * 0.02
            const expressions = guestVrm.expressionManager
            if (expressions !== null && expressions !== undefined) {
              try {
                expressions.setValue('blink', Math.sin(time * 1.4 + entry.phase) > 0.985 ? 1 : 0)
                if (entry.talking === true) expressions.setValue('aa', (Math.sin(time * 9) * 0.5 + 0.5) * 0.55)
              } catch {
                /* the model may not carry these expressions */
              }
            }
            guestVrm.update(dt)
            const bone = guestVrm.humanoid.getNormalizedBoneNode('head')
            if (bone !== null && bone !== undefined) {
              bone.getWorldPosition(hostBone)
              projected.copy(hostBone)
              projected.y += 0.24
              projected.project(camera)
              const rawX = (projected.x * 0.5 + 0.5) * width
              const rawY = (-projected.y * 0.5 + 0.5) * height
              anchors.set(entry.who, { x: rawX, y: rawY, scale: 0.95, visible: true })
            }
            continue
          }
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
          // The bubble is anchored to the head, but its own width must stay inside the
          // frame, otherwise a long line hangs off the left edge of the room.
          const half = Math.max(170, element.offsetWidth / 2)
          const x = Math.min(Math.max(anchor.x, half + 10), Math.max(half + 10, width - half - 10))
          const lift = Math.max(24, element.offsetHeight + 6)
          const y = Math.min(Math.max(anchor.y, lift), Math.max(lift, height - 16))
          element.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${anchor.scale.toFixed(3)})`
          element.style.opacity = anchor.visible ? '1' : '0'
        }
        controls.target.x = Math.max(-2.4, Math.min(2.4, controls.target.x))
        controls.target.y = Math.max(0.7, Math.min(2.5, controls.target.y))
        controls.target.z = Math.max(-3.8, Math.min(1.2, controls.target.z))
        controls.update()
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
          controls.dispose()
          if (hostVrm !== null) {
            if (hostVrmGroup !== null) scene.remove(hostVrmGroup)
            try {
              VRMUtils.deepDispose(hostVrm.scene)
            } catch {
              /* older models may not expose deepDispose */
            }
            hostVrm = null
            hostVrmGroup = null
          }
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
