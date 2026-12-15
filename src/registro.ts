const buscador = document.querySelector<HTMLFormElement>('#buscador')!
const campo = <T extends HTMLElement>(id: string) => buscador.querySelector<T>('#' + id)!
const buscar = campo<HTMLInputElement>('buscar')
const filtrar = campo('filtrar')
const panel = campo('filtros')
const filtros = [...panel.querySelectorAll<HTMLSelectElement>('select')]
const reiteradas = campo<HTMLInputElement>('repite')
// En la portada, buscar o filtrar lleva a la lista completa.
const vivo = buscador.hasAttribute('data-vivo')
let peticion: AbortController | undefined
let espera: ReturnType<typeof setTimeout>
let actual = location.pathname + location.search

async function actualizar(escribiendo = false) {
  clearTimeout(espera)
  if (!vivo) return buscador.submit()
  peticion?.abort()
  const { signal } = (peticion = new AbortController())
  const query = new URLSearchParams()
  for (const [nombre, valor] of new FormData(buscador)) if (valor) query.append(nombre, String(valor))
  try {
    // El servidor redirige a la URL propia de cada combinación de filtros.
    const respuesta = await fetch(buscador.action + '?' + query, { signal })
    if (!respuesta.ok) throw new Error()
    const pagina = new DOMParser().parseFromString(await respuesta.text(), 'text/html')
    if (signal.aborted) return
    const cambiar = () => {
      for (const id of ['titulo', 'vistas', 'resultados'])
        document.getElementById(id)!.replaceWith(pagina.getElementById(id)!)
    }
    // Un filtro cambia toda la lista de una vez: un fundido breve evita el salto.
    // Al escribir no, porque la lista se actualiza con cada tecla.
    const fundido = !escribiendo && !matchMedia('(prefers-reduced-motion: reduce)').matches
    if (fundido && document.startViewTransition) await document.startViewTransition(cambiar).updateCallbackDone
    else cambiar()
    document.getElementById('total')!.textContent = pagina.getElementById('total')!.textContent
    document.title = pagina.title
    // Mantén las etiquetas de la URL visible al filtrar sin recargar la página.
    const seo =
      'meta[name="description"],meta[name="robots"],meta[property^="og:"],meta[name^="twitter:"],link[rel="canonical"],script[type="application/ld+json"]'
    document.head.querySelectorAll(seo).forEach((el) => el.remove())
    document.head.append(...pagina.head.querySelectorAll(seo))
    filtrar.classList.toggle('active', filtros.some((f) => f.value) || reiteradas.checked)
    const { pathname, search } = new URL(respuesta.url)
    if (actual !== pathname + search) {
      actual = pathname + search
      history[escribiendo ? 'replaceState' : 'pushState'](null, '', actual)
    }
  } catch {
    if (!signal.aborted) buscador.submit()
  }
}
const borrar = () => {
  buscar.value = ''
  if (vivo) actualizar(true)
  buscar.focus()
}

buscador.addEventListener('submit', (event) => {
  event.preventDefault()
  actualizar()
})
buscar.addEventListener('input', () => {
  if (!vivo) return
  clearTimeout(espera)
  espera = setTimeout(actualizar, 200, true)
})
panel.addEventListener('change', () => actualizar())
campo('borrar').addEventListener('click', borrar)
campo<HTMLButtonElement>('limpiar').addEventListener('click', () => {
  for (const f of filtros) f.value = ''
  reiteradas.checked = false
  if (vivo) actualizar()
})
filtrar.addEventListener('click', () => {
  panel.dataset.animar = ''
  panel.hidden = !panel.hidden
  filtrar.setAttribute('aria-expanded', String(!panel.hidden))
})
window.addEventListener('popstate', () => {
  if (actual !== location.pathname + location.search) location.reload()
})
document.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.isComposing)
    return
  if (event.key === 'Escape' && event.target === buscar) {
    event.preventDefault()
    if (buscar.value) borrar()
    else buscar.blur()
  }
  if (event.key === '/' && !document.activeElement?.matches('input,textarea,select,[contenteditable]')) {
    event.preventDefault()
    buscar.focus()
  }
})
