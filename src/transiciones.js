// Al pasar de una lista a la ficha (o volver), el logo de la fila que se pulsó
// comparte nombre con el de la cabecera de la ficha y viaja entre las dos páginas.
// Se carga en <head> sin aplazar para que «pagereveal» llegue a tiempo.
;(() => {
  const ruta = (url) => (url ? new URL(url).pathname : '')
  const logoDe = (pathname) =>
    pathname ? document.querySelector(`a.row[href="${CSS.escape(pathname)}"] img`) : null
  const nombrar = (img, transicion) => {
    if (!img || !transicion) return
    img.style.viewTransitionName = 'logo'
    transicion.finished.finally(() => {
      img.style.viewTransitionName = ''
    })
  }
  addEventListener('pageswap', (event) => {
    nombrar(logoDe(ruta(event.activation?.entry?.url)), event.viewTransition)
  })
  addEventListener('pagereveal', (event) => {
    if (!event.viewTransition || !window.navigation?.activation) return
    nombrar(logoDe(ruta(navigation.activation.from?.url)), event.viewTransition)
  })
})()
