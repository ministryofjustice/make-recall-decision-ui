const storageKey = `check-booking-details-scroll:${window.location.pathname}`
const accordion = document.getElementById('check-booking-details')

accordion.addEventListener('click', event => {
  const link = event.target.closest('a[id^="edit-"]')
  if (
    !link ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return
  }

  try {
    sessionStorage.setItem(
      storageKey,
      JSON.stringify({ anchor: link.id, editPath: new URL(link.href).pathname, scrollY: window.scrollY }),
    )
  } catch (error) {
    console.error('Unable to save booking details scroll position', error)
  }
})

window.addEventListener('pageshow', () => {
  try {
    const saved = sessionStorage.getItem(storageKey)
    if (!saved) return
    sessionStorage.removeItem(storageKey)

    const { anchor, editPath, scrollY } = JSON.parse(saved)
    if (
      window.location.hash === `#${anchor}` &&
      document.referrer &&
      new URL(document.referrer).pathname === editPath &&
      Number.isFinite(scrollY)
    ) {
      window.scrollTo(0, scrollY)
    }
  } catch (error) {
    console.error('Unable to restore booking details scroll position', error)
  }
})
