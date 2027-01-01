import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import fragmentShader from './flacon.glsl?raw'
import { scents } from './scents'

function makeLabel(name: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 900
  canvas.height = 960
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createLinearGradient(0, 0, 900, 100)
  gradient.addColorStop(0, '#e1c9ad')
  gradient.addColorStop(0.35, '#fff4e1')
  gradient.addColorStop(1, '#eedbc1')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 900, 960)
  for (let i = 0; i < 90000; i++) {
    ctx.fillStyle = 'rgba(64,25,10,.045)'
    ctx.fillRect(Math.random() * 900, Math.random() * 960, 2, 2)
  }
  ctx.strokeStyle = '#a7783d'
  ctx.lineWidth = 5
  ctx.strokeRect(23, 23, 854, 914)
  ctx.lineWidth = 2
  ctx.strokeRect(35, 35, 830, 890)
  ctx.lineWidth = 4
  for (let i = 0; i < 6; i++) {
    ctx.beginPath()
    ctx.ellipse(450, 179, 22, 79, (i * Math.PI) / 6, 0, 2 * Math.PI)
    ctx.stroke()
  }
  ctx.fillStyle = '#360f0d'
  ctx.textAlign = 'center'
  function line(str: string, font: string, spacing: number, y: number) {
    ctx.font = font
    ctx.letterSpacing = spacing + 'px'
    ctx.fillText(str, 450 + spacing / 2, y)
  }
  line('VELOUR', '147px Velour, serif', 9, 420)
  line('PARIS', '36px Arial', 17, 495)
  line(name, 'italic 110px Velour, serif', 0, 674)
  line('EAU DE PARFUM', '33px Arial', 7, 820)
  line('50 ML    1.7 FL. OZ.', '24px Arial', 4, 875)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export function createBottle(canvas: HTMLCanvasElement, ready: () => void) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(28, 1, 0.1, 60)
  camera.position.z = 13
  const group = new T.Group()
  scene.add(group)
  const cap = new T.Group()
  group.add(cap)
  let active = 0
  let dirty = true
  const textures = scents.map((s) =>
    new T.TextureLoader().load('./' + s.image + '.webp', () => {
      dirty = true
    }),
  )
  const labels = scents.map((s) => makeLabel(s.name))
  const uniforms = {
    tint: { value: new T.Vector3(...scents[0].tint) },
    garden: { value: textures[0] },
    level: { value: 1.03 },
  }
  function surface(finish: number) {
    return new T.ShaderMaterial({
      uniforms: { ...uniforms, finish: { value: finish } },
      vertexShader: `
        varying vec3 norm,eye,pos;
        varying vec2 tex;
        void main() {
          pos = position;
          tex = uv;
          norm = normalMatrix*normal;
          vec4 v = modelViewMatrix*vec4(position,1.);
          eye = -v.xyz;
          gl_Position = projectionMatrix*v;
        }`,
      fragmentShader,
    })
  }
  const gold = surface(1)
  const body = new T.Mesh(new RoundedBoxGeometry(2.55, 2.93, 1.32, 12, 0.29), surface(0))
  body.position.y = -0.59
  group.add(body)
  const label = new T.Mesh(new T.PlaneGeometry(1.56, 1.664), new T.MeshBasicMaterial({ map: labels[0] }))
  label.position.set(0, -0.56, 0.662)
  group.add(label)

  function collar(parent: T.Group, y: number, profile: number[][], material = gold) {
    const mesh = new T.Mesh(
      new T.LatheGeometry(
        profile.map(([r, h]) => new T.Vector2(r, h)),
        128,
      ),
      material,
    )
    mesh.position.y = y
    parent.add(mesh)
  }
  collar(group, 0.85, [
    [0.42, 0],
    [0.42, 0.054],
    [0.39, 0.08],
    [0.32, 0.08],
    [0.32, 0.25],
    [0.35, 0.26],
    [0.35, 0.39],
    [0.22, 0.4],
    [0.22, 0.68],
    [0, 0.68],
  ])
  collar(group, 0.95, [
    [0.33, 0],
    [0.334, 0.02],
    [0.33, 0.035],
  ])
  collar(cap, 1.16, [
    [0.01, 0],
    [0.54, 0],
    [0.57, 0.025],
    [0.575, 0.08],
    [0.57, 0.1],
    [0.57, 0.793],
    [0.58, 0.81],
    [0.58, 0.85],
    [0.55, 0.88],
    [0.49, 0.89],
    [0.48, 0.88],
    [0, 0.88],
  ])
  cap.add(new T.Mesh(new T.CylinderGeometry(0.576, 0.576, 0.68, 256, 1, true), surface(2)))
  cap.children[1].position.y = 1.61

  // Fold a small curved surface along its midrib, then scatter petals in depth.
  const petal = new T.PlaneGeometry(1, 1, 14, 14)
  const vertices = petal.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i)
    vertices.setXYZ(
      i,
      x * Math.sqrt(1 - 3.9 * y * y) * (0.83 + y * 0.48),
      y,
      x * x * 0.56 - y * y * 0.58,
    )
  }
  petal.computeVertexNormals()
  const petalMaterial = new T.MeshStandardMaterial({
    color: 0x9c122c,
    side: T.DoubleSide,
    roughness: 0.66,
  })
  const petals = Array.from({ length: 12 }, () => {
    const mesh = new T.Mesh(petal, petalMaterial)
    scene.add(mesh)
    return mesh
  })
  const lamp = new T.DirectionalLight(0xffe2ce, 3.5)
  lamp.position.set(-4, 5, 3)
  scene.add(lamp, new T.AmbientLight(0xffc6be, 0.63))

  let width = 0,
    height = 0,
    frame = 0,
    previous = 0,
    elapsed = 0,
    shown = false
  let yaw = 0,
    pitch = 0,
    turn = 0
  const state = { x: 0, y: 0, rotation: 0, progress: 0, index: 0, reduced: false }
  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6, Math.sqrt(2400000 / (width * height))))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    dirty = true
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  function draw(time: number) {
    frame = requestAnimationFrame(draw)
    const dt = Math.min(0.06, (time - previous) * 0.001)
    previous = time
    const { progress: p, reduced, index } = state
    if (!dirty && reduced && active === index) return
    dirty = false
    if (!reduced) elapsed += dt
    const ease = reduced ? 1 : 1 - Math.exp(-dt * 7)
    yaw += (state.rotation + state.x * 0.27 - yaw) * ease
    pitch += (state.y * 0.14 - pitch) * ease
    if (index !== active) {
      active = index
      turn = reduced ? 0 : Math.PI * 2
      uniforms.tint.value.fromArray(scents[index].tint)
      uniforms.garden.value = textures[index]
      label.material.map = labels[index]
      petalMaterial.color.set([0xa41532, 0xffe8bc, 0xee8536][index])
    }
    turn *= 1 - ease * 0.62
    const mobile = width <= 740
    const unit = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360)
    const float = reduced ? 0 : Math.sin(elapsed * 0.93) * 0.038
    const scale = mobile
      ? Math.min(0.49, height * 0.0006, camera.aspect * 1.12)
      : Math.min(1.015, camera.aspect * 0.76)
    group.scale.setScalar(
      scale * (1 - p * (mobile ? 0.17 : 0.16) - (mobile ? 0 : 0.24 * Math.sin(p * Math.PI))),
    )
    group.position.set(
      (mobile ? 0.06 * (1 - p) : 0.187 - 0.41 * p) * unit * camera.aspect,
      float + (mobile ? -0.12 + 1.72 * p : -0.13 - 0.27 * p),
      0,
    )
    group.rotation.set(
      0.065 + pitch,
      -0.09 + yaw + turn + (reduced ? 0 : p * Math.PI * 2),
      -0.219 + 0.34 * p + float * 0.25,
      'ZXY',
    )
    cap.position.y = p * 0.89
    cap.rotation.z = -0.09 * p
    petals.forEach((mesh, i) => {
      const angle = i * 2.4 + p * 2.4 + elapsed * 0.065
      const radius = (1.48 + (i % 4) * 0.33) * scale
      mesh.position.set(
        group.position.x + Math.cos(angle) * radius * p * (mobile ? 1 : 0.91),
        group.position.y + Math.sin(angle) * radius * p,
        Math.sin(i * 8) * 1.7,
      )
      mesh.rotation.set(i + angle * 0.93, angle * 1.4, angle)
      mesh.scale.setScalar(p * scale * (0.21 + (i % 3) * 0.095))
      mesh.visible = p > 0.035
    })
    renderer.render(scene, camera)
    if (!shown) {
      shown = true
      ready()
    }
  }
  const visibility = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame)
    if (entry.isIntersecting) {
      dirty = true
      frame = requestAnimationFrame(draw)
    }
  })
  visibility.observe(canvas)
  return {
    update(changes: Partial<typeof state>) {
      Object.assign(state, changes)
      dirty = true
    },
    dispose() {
      cancelAnimationFrame(frame)
      visibility.disconnect()
      observer.disconnect()
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose()
          obj.material.dispose()
        }
      })
      ;[...labels, ...textures].forEach((t) => t.dispose())
      renderer.dispose()
    },
  }
}
