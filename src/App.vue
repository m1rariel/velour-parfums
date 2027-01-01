<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, nextTick } from 'vue'
import { questions, scents } from './scents'
import type { createBottle } from './bottle'

const index = ref(0)
const scent = computed(() => scents[index.value])
const menu = ref(false)
const menuButton = ref<HTMLButtonElement>()
const stage = ref<HTMLElement>()
const hero = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const interactive = ref(false)
const quiz = ref<HTMLDialogElement>()
const heading = ref<HTMLElement>()
const answers = ref<number[]>([])
const question = computed(() => questions[answers.value.length])
const match = computed(() => {
  const votes = answers.value
  return votes.find((v) => votes.filter((a) => v === a).length > 1) ?? votes[2]
})

function select(i: number) {
  index.value = (i + scents.length) % scents.length
  rotation = 0
  bottle?.update({ index: index.value, rotation })
}
function goTo(i: number) {
  select(i)
  quiz.value?.close()
  hero.value?.scrollIntoView()
  hero.value?.focus({ preventScroll: true })
}
function openQuiz() {
  menu.value = false
  answers.value = []
  quiz.value?.showModal()
  nextTick(() => heading.value?.focus())
}
function answer(i: number) {
  if (i < 0) answers.value.pop()
  else answers.value.push(i)
  nextTick(() => heading.value?.focus())
}

let bottle: ReturnType<typeof createBottle> | undefined
let rotation = 0
let drag: { pointerId: number; x: number } | undefined
const motion = matchMedia('(prefers-reduced-motion: reduce)')
function scroll() {
  if (!stage.value || !hero.value) return
  const distance = hero.value.offsetHeight
  const ratio = Math.max(0, Math.min(1, -stage.value.getBoundingClientRect().top / distance))
  const mobile = hero.value.clientWidth <= 740
  const phase = mobile ? ratio : Math.min(1, Math.max(0, (ratio - 0.14) / 0.53))
  const p = motion.matches ? Number(phase > 0.5) : phase * phase * (3 - 2 * phase)
  // On narrow screens the description spans the full width. Let the model
  // travel with each section and switch between them while it is out of view.
  const offset = mobile ? Number(ratio > 0.43) - ratio : 0
  const fade = mobile ? Math.max(0, Math.min(1, (Math.abs(ratio - 0.43) - 0.015) * 6)) : 1
  stage.value.style.setProperty('--offset', offset * 100 + '%')
  stage.value.style.setProperty('--fade', String(fade))
  stage.value.style.setProperty('--p', String(p))
  bottle?.update({ progress: p, reduced: motion.matches })
}
function dismissMenu() {
  if (!menu.value || quiz.value?.open) return
  menu.value = false
  nextTick(() => menuButton.value?.focus())
}
function toggleMenu() {
  menu.value = !menu.value
  if (menu.value) nextTick(() => document.querySelector<HTMLElement>('#links a')?.focus())
}
function move(e: PointerEvent) {
  if (drag) {
    if (e.pointerId !== drag.pointerId) return
    rotation += (e.clientX - drag.x) * 0.015
    drag.x = e.clientX
    bottle?.update({ rotation })
  } else if (!motion.matches && e.pointerType === 'mouse') {
    bottle?.update({ x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 })
  }
}
function start(e: PointerEvent) {
  if (!interactive.value || drag || !e.isPrimary) return
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  drag = { pointerId: e.pointerId, x: e.clientX }
}
function endDrag(e: PointerEvent) {
  if (drag?.pointerId === e.pointerId) drag = undefined
}
function rotate(dir: number) {
  rotation += (dir * Math.PI) / 5
  bottle?.update({ rotation })
}
function lost() {
  interactive.value = false
  bottle?.dispose()
  bottle = undefined
}
let alive = true
onMounted(async () => {
  scroll()
  window.addEventListener('resize', scroll)
  window.addEventListener('scroll', scroll, { passive: true })
  motion.addEventListener('change', scroll)
  try {
    if (!canvas.value?.getContext('webgl2', { alpha: true, antialias: true })) return
    const [{ createBottle }] = await Promise.all([
      import('./bottle'),
      document.fonts.load('100px Velour'),
      document.fonts.load('italic 100px Velour'),
    ])
    if (!alive) return
    bottle = createBottle(canvas.value, () => (interactive.value = true))
    bottle.update({ index: index.value })
    scroll()
  } catch {
    lost()
  }
})
onBeforeUnmount(() => {
  alive = false
  lost()
  window.removeEventListener('scroll', scroll)
  window.removeEventListener('resize', scroll)
  motion.removeEventListener('change', scroll)
})
</script>

<template>
  <svg class="symbols" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <symbol id="seal" viewBox="-32 -32 64 64">
      <ellipse
        v-for="i in 6"
        :key="i"
        :transform="'rotate(' + i * 30 + ')'"
        rx="8"
        ry="30"
        fill="none"
        stroke="currentColor"
        stroke-width="1.45"
      />
    </symbol>
    <symbol id="arrow" viewBox="0 0 30 20">
      <path d="M1 10h27m-9-8q2 5 9 8-7 3-9 8" fill="none" stroke="currentColor" stroke-width="1.35" />
    </symbol>
    <symbol id="star" viewBox="0 0 22 22">
      <path d="M11 0Q12 10 22 11Q12 12 11 22Q10 12 0 11Q10 10 11 0" fill="currentColor" />
    </symbol>
  </svg>
  <main @keydown.esc="dismissMenu">
    <div ref="stage" class="stage" :style="{ '--tone': scent.tone }" @pointermove="move">
      <div class="scene">
        <div class="sticky">
          <canvas
            ref="canvas"
            :class="{ ready: interactive }"
            aria-hidden="true"
            @webglcontextlost="lost"
          ></canvas>
          <img v-if="!interactive" class="fallback" :src="'./' + scent.image + '-bottle.webp'" alt="" />
        </div>
      </div>
      <section id="home" ref="hero" class="hero" tabindex="-1" aria-label="Featured perfume">
        <div class="garden">
          <img
            v-for="(s, i) in scents"
            :key="s.name"
            :class="{ active: index === i }"
            :src="'./' + s.image + '.webp'"
            alt=""
          />
        </div>
        <header>
          <a href="#home" class="brand" aria-label="Velour Paris home" @click="menu = false">
            <svg><use href="#seal" /></svg>VELOUR
          </a>
          <nav :class="{ open: menu }" @click="menu = false" id="links">
            <a href="#collection">Collection</a>
            <a href="#notes">Scent notes</a>
            <a href="#maison">The Maison</a>
          </nav>
          <button class="outline" @click="openQuiz">
            <svg><use href="#star" /></svg>Find your scent
          </button>
          <button
            ref="menuButton"
            class="menu"
            :aria-expanded="menu"
            aria-controls="links"
            :aria-label="menu ? 'Close menu' : 'Open menu'"
            @click="toggleMenu"
          >
            <span></span><span></span>
          </button>
        </header>
        <div class="copy" aria-live="polite">
          <div :key="index" class="reveal">
            <p class="eyebrow">
              <span>Nº 0{{ index + 1 }}</span
              ><i></i>Eau de parfum
            </p>
            <h1>
              {{ scent.name.split(' ')[0] }}<em>{{ scent.name.split(' ')[1] }}</em>
            </h1>
            <p class="story">{{ scent.story }}</p>
          </div>
          <a class="link" href="#notes"
            >Discover the notes <svg><use href="#arrow" /></svg
          ></a>
        </div>
        <div
          v-if="interactive"
          class="handle"
          role="group"
          tabindex="0"
          :aria-label="scent.name + ' perfume bottle. Drag or use the left and right arrows to rotate.'"
          @pointerdown="start"
          @pointerup="endDrag"
          @pointercancel="endDrag"
          @lostpointercapture="endDrag"
          @keydown.left.prevent="rotate(-1)"
          @keydown.right.prevent="rotate(1)"
        ></div>
        <div class="toolbar">
          <div class="controls">
            <button aria-label="Previous fragrance" @click="select(index - 1)">
              <svg><use href="#arrow" /></svg>
            </button>
            <button aria-label="Next fragrance" @click="select(index + 1)">
              <svg><use href="#arrow" /></svg>
            </button>
            <span>0{{ index + 1 }}</span>
            <div class="track"><b :style="{ transform: 'translateX(' + index * 100 + '%)' }"></b></div>
            <span>03</span>
          </div>
          <span v-if="interactive" class="hint">
            <svg viewBox="0 0 38 20" fill="none" stroke="currentColor">
              <path d="M14 16C-8 13 0 3 19 3S45 14 23 16m4-5-5 5 6 3" /></svg
            >Drag to rotate
          </span>
        </div>
      </section>

      <section id="notes" class="notes">
        <div>
          <p class="eyebrow">{{ scent.name }}<i></i>{{ scent.family }}</p>
          <h2>Scent <em>notes</em></h2>
          <div class="layer" v-for="([title, text], i) in scent.notes" :key="title">
            <span>{{ ['Top', 'Heart', 'Base'][i] }}</span>
            <div>
              <h3>{{ title }}</h3>
              <p>{{ text }}</p>
            </div>
          </div>
          <a class="link" href="#collection"
            >Explore the collection <svg><use href="#arrow" /></svg
          ></a>
        </div>
      </section>
    </div>
    <section id="collection">
      <p class="eyebrow">
        <svg><use href="#seal" /></svg>Three botanical eaux de parfum
      </p>
      <h2>The <em>collection</em></h2>
      <button v-for="(s, i) in scents" :key="s.name" @click="goTo(i)" class="row">
        <span>0{{ i + 1 }}</span
        ><img loading="lazy" :src="'./' + s.image + '.webp'" alt="" /><strong>{{ s.name }}</strong>
        <small>{{ s.family }}</small
        ><svg><use href="#arrow" /></svg>
      </button>
    </section>
    <section id="maison">
      <img
        loading="lazy"
        src="/atelier.webp"
        alt="A perfumer measuring golden essence beside garden roses"
      />
      <div>
        <p class="eyebrow">Maison Velour<i></i>Paris</p>
        <h2>Beyond <br />the <em>bloom</em></h2>
        <p>
          Our first perfume began with a rose at midnight. In the cool of a Paris courtyard, its
          sweetness had given way to something darker, almost peppery.
        </p>
        <p>
          We build each composition around a moment like that. A twist of rind brings light to magnolia.
          A drop of resin gives the pale dust of iris the warmth of sunlit skin.
        </p>
        <a class="link" href="#finder"
          >Find your scent <svg><use href="#arrow" /></svg
        ></a>
      </div>
    </section>
    <section id="finder">
      <svg><use href="#seal" /></svg>
      <h2>Which scent <br />is <em>yours?</em></h2>
      <p>Three questions to find your signature fragrance.</p>
      <button class="outline" @click="openQuiz">
        Begin the scent finder <svg><use href="#arrow" /></svg>
      </button>
    </section>
    <footer>
      <a class="brand" href="#home"
        ><svg><use href="#seal" /></svg>VELOUR</a
      ><span>Portfolio concept · No products for sale</span><a href="#home">Back to top ↑</a>
    </footer>
  </main>
  <dialog ref="quiz" aria-labelledby="question" @click.self="quiz?.close()">
    <div class="quiz">
      <button class="close" aria-label="Close scent finder" @click="quiz?.close()">×</button>
      <p class="eyebrow">
        Scent finder<i></i>{{ question ? '0' + (answers.length + 1) + ' / 03' : 'Your match' }}
      </p>
      <h2 id="question" ref="heading" tabindex="-1">{{ question?.title ?? scents[match].name }}</h2>
      <template v-if="question">
        <button v-for="(o, i) in question.options" :key="o" @click="answer(i)" class="choice">
          {{ o }}<svg><use href="#arrow" /></svg>
        </button>
        <button v-if="answers.length" class="back" @click="answer(-1)">← Previous question</button>
      </template>
      <template v-else>
        <p>{{ scents[match].story }}</p>
        <button class="link" @click="goTo(match)">
          Explore {{ scents[match].name }} <svg><use href="#arrow" /></svg>
        </button>
        <button class="back" @click="openQuiz">Start again</button>
      </template>
    </div>
  </dialog>
</template>
