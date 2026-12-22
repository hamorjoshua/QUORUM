import type { Side } from './hand.ts'

const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const pieces = () => Array.from(document.querySelectorAll<HTMLElement>('main [data-person]'))
const ease = 'cubic-bezier(.21,.73,.31,1)'
const middle = (box: DOMRect) => [box.x + box.width / 2, box.y + box.height / 2] as const
const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()

// Moves are visual only. Match the cards by person, even when their roles change.
export function capture() {
  document.querySelectorAll('.departing').forEach((n) => n.remove())
  return new Map(
    pieces().map((card) => [
      card.dataset.person!,
      {
        card,
        box: card.getBoundingClientRect(),
        seated: card.classList.contains('seat'),
        played: card.getAttribute('aria-pressed') === 'true',
      },
    ]),
  )
}

function flip(card: HTMLElement, delay: number, duration: number, reverse = false) {
  // Switch faces at the edge of the turn, including on flat WebKit compositors.
  const timing: KeyframeAnimationOptions = {
    duration,
    delay,
    fill: reverse ? 'both' : 'backwards',
    direction: reverse ? 'reverse' : 'normal',
  }
  const flat = 'perspective(650px) rotateY(0deg)'
  card
    .querySelector('.turn')!
    .animate(
      [
        { transform: flat },
        { transform: flat, offset: 0.16, easing: 'ease-in' },
        { transform: 'perspective(650px) rotateY(90deg)', offset: 0.5 },
        { transform: 'perspective(650px) rotateY(-90deg)', offset: 0.5, easing: 'ease-out' },
        { transform: flat },
      ],
      timing,
    )
  card.querySelector('.back')!.animate([{ opacity: 1 }, { opacity: 0 }], {
    ...timing,
    easing: 'steps(1, end)',
    duration: duration / 2,
    delay: reverse ? delay + duration / 2 : delay,
  })
}

function slide(card: HTMLElement, from: DOMRect, delay: number, order: number, deal = false) {
  const to = card.getBoundingClientRect()
  const [x, y] = middle(from)
  const [u, v] = middle(to)
  const dx = x - u,
    dy = y - v,
    scale = from.width / to.width
  const height = from.height / to.height
  // Revealing a vote changes the height of a councillor, but its top edge stays put.
  if (!deal && Math.hypot(dx, from.top - to.top) < 1 && Math.abs(scale - 1) < 0.01) return
  const sign = dx > 0 ? -1 : 1
  const duration = deal ? 480 : Math.min(430, 215 + Math.hypot(dx, dy) * 0.56)
  const zIndex = 30 - order
  const start = `translate3d(${dx}px,${dy}px,0) rotate(${deal ? -9 : 0}deg) scale(${scale},${height})`
  const arc = `translate3d(${dx * 0.43}px,${dy * 0.43 - (deal ? 36 : 14)}px,0) rotate(${sign * (deal ? 10 : 4)}deg) scale(${0.5 + 0.55 * scale},${0.5 + 0.55 * height})`
  card.animate(
    [
      { transform: start, zIndex },
      { transform: arc, zIndex, offset: 0.46 },
      { transform: 'translate3d(0,2px,0) rotate(.6deg) scale(.99)', zIndex, offset: 0.86 },
      { transform: 'none', zIndex },
    ],
    { duration, delay, easing: ease, fill: 'backwards' },
  )
  if (deal) flip(card, delay, duration * 0.82)
}

function retire(old: HTMLElement, from: DOMRect) {
  const [x, y] = middle(from)
  const [u, v] = middle(rect('header [data-action="ledger"]'))
  old.classList.add('departing')
  old.setAttribute('aria-hidden', 'true')
  old.inert = true
  Object.assign(old.style, {
    left: from.left + 'px',
    top: from.top + 'px',
    width: from.width + 'px',
    height: from.height + 'px',
  })
  document.body.append(old)
  flip(old, 0, 260, true)
  const exit = old.animate(
    [
      { transform: 'translateY(0)' },
      { transform: 'translateY(-12px) rotate(-7deg)', offset: 0.2 },
      { transform: `translate(${u - x}px,${v - y}px) rotate(14deg) scale(.2)`, opacity: 0 },
    ],
    { duration: 410, easing: 'ease-in-out' },
  )
  exit.onfinish = exit.oncancel = () => old.remove()
}

export function moveCards(from: ReturnType<typeof capture>, action: string) {
  if (reduced.matches || !Element.prototype.animate || action === 'resume') return
  const cards = pieces()
  if (action === 'reset') {
    // Start the whole packet face down, then peel one card at a time from its top.
    const [x, y] = middle(rect('.mat'))
    const width = rect('.slot').width
    const interval = 92
    document.querySelector('.mat .actions')!.animate([{ opacity: 0 }, { opacity: 1 }], {
      delay: cards.length * interval + 155,
      duration: 170,
      fill: 'backwards',
    })
    cards.forEach((card, i) => {
      const nudge = i * 0.65
      const packet = new DOMRect(
        x - width / 2 + nudge,
        y - width * 0.71 + nudge,
        width,
        width * 1.42,
      )
      slide(card, packet, 145 + i * interval, i, true)
    })
    return
  }
  for (const card of cards) {
    const old = from.get(card.dataset.person!)
    const seated = card.classList.contains('seat')
    const played = card.getAttribute('aria-pressed') === 'true'
    if (!old) {
      const source = seated ? 'header [data-action="ledger"]' : '.patron .portrait'
      slide(card, rect(source), seated ? 80 : 280, 0)
    } else {
      from.delete(card.dataset.person!)
      const delay = action === 'vote' ? (seated ? (old.seated ? 100 : 200) : 60) : 0
      slide(card, old.box, delay, old.played !== played || old.seated !== seated ? 0 : 6)
    }
  }
  for (const old of from.values()) if (old.seated) retire(old.card, old.box)
}

export function liftCard(source: HTMLElement, dialog: HTMLDialogElement) {
  if (reduced.matches || !Element.prototype.animate) return
  const closeup = dialog.querySelector<HTMLElement>('.enlarged')!
  const box = closeup.getBoundingClientRect()
  slide(closeup, source.getBoundingClientRect(), 0, 0)
  dialog.addEventListener(
    'close',
    () => {
      if (source.isConnected && source.matches('.piece') && !reduced.matches)
        slide(source, box, 0, 0)
    },
    { once: true },
  )
}

export function handleCards(
  play: (name: string, side?: Side) => void,
  inspect: (name: string) => void,
) {
  const main = document.querySelector('main')!
  let active: HTMLElement | null = null
  let suppressClick = false
  // Lifting a finger after a hold can send the click to the new dialog.
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (event.isPrimary) suppressClick = false
    },
    true,
  )
  document.addEventListener(
    'click',
    (e) => {
      if (suppressClick && e.detail !== 0) {
        suppressClick = false
        e.preventDefault()
        e.stopPropagation()
      }
    },
    true,
  )
  main.addEventListener('keydown', (e) => {
    const card = (e.target as Element).closest<HTMLElement>('[data-pick]')
    if (card && e.key.toLowerCase() === 'i' && !e.metaKey && !e.ctrlKey && !e.altKey)
      inspect(card.dataset.pick!)
  })
  main.addEventListener('contextmenu', (e) => {
    if ((e.target as Element).closest('[data-pick]')) e.preventDefault()
  })
  main.addEventListener('pointerdown', (down) => {
    if (!down.isPrimary || down.button !== 0 || active?.isConnected) return
    const card = (down.target as Element).closest<HTMLElement>('[data-pick]')
    if (!card) return
    active = card
    const name = card.dataset.pick!
    const played = card.getAttribute('aria-pressed') === 'true'
    const slots = Array.from(main.querySelectorAll<HTMLElement>('.slot'))
    const mat = rect('.mat')
    let dragging = false
    let side: Side | undefined
    card.getAnimations?.({ subtree: true }).forEach((a) => a.finish())
    card.classList.add('held')
    card.setPointerCapture(down.pointerId)
    const timer = window.setTimeout(() => {
      if (!card.isConnected) return
      abort.abort()
      active = null
      suppressClick = true
      card.classList.remove('held')
      inspect(name)
    }, 470)
    const abort = new AbortController()
    const options = { signal: abort.signal }
    card.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerId !== down.pointerId) return
        const dx = event.clientX - down.clientX,
          dy = event.clientY - down.clientY
        if (!dragging && Math.hypot(dx, dy) < 8) return
        window.clearTimeout(timer)
        dragging = true
        const tilt = reduced.matches ? 0 : Math.max(-9, Math.min(9, dx * 0.08))
        card.style.transform = `translate3d(${dx}px,${dy}px,0) rotate(${tilt}deg)`
        side = undefined
        if (!played && event.clientY < mat.bottom + 18 && event.clientY > mat.top - 24) {
          side = event.clientX < mat.x + mat.width / 2 ? 0 : 1
          if (slots[side]!.querySelector('button') && document.querySelector('.slot .empty'))
            side = side ? 0 : 1
        }
        slots.forEach((slot, i) => slot.classList.toggle('target', side === i))
      },
      options,
    )

    const stop = (event: PointerEvent) => {
      if (event.pointerId !== down.pointerId) return
      abort.abort()
      active = null
      window.clearTimeout(timer)
      slots.forEach((slot) => slot.classList.remove('target'))
      card.classList.remove('held')
      if (!dragging) return
      suppressClick = true
      const last = card.getBoundingClientRect()
      const travel = event.clientY - down.clientY
      const dropped = played
        ? travel > 44 || event.clientY > mat.bottom + 16
        : side !== undefined || travel < -45
      if (event.type === 'pointerup' && dropped && card.isConnected) play(name, side)
      else {
        card.style.transform = ''
        if (!reduced.matches && typeof card.animate === 'function') slide(card, last, 0, 0)
      }
    }
    card.addEventListener('pointerup', stop, options)
    card.addEventListener('pointercancel', stop, options)
    card.addEventListener('lostpointercapture', stop, options)
  })
}
