const MONTHS = {
  'ม.ค.': 1, 'ก.พ.': 2, 'มี.ค.': 3, 'เม.ย.': 4, 'พ.ค.': 5, 'มิ.ย.': 6,
  'ก.ค.': 7, 'ส.ค.': 8, 'ก.ย.': 9, 'ต.ค.': 10, 'พ.ย.': 11, 'ธ.ค.': 12,
}

// "14 ม.ค. 2570" -> { y: 2027, m: 1, d: 14 }
export function parseThaiDate(text) {
  const [d, mon, be] = text.trim().split(/\s+/)
  const m = MONTHS[mon]
  if (!m) return null
  return { y: Number(be) - 543, m, d: Number(d) }
}

// "13:00-16:00" -> { start: "13:00", end: "16:00" }
export function parseTime(text) {
  const [start, end] = text.split('-').map((s) => s.trim())
  return { start, end }
}

// Today's calendar date in Thailand, regardless of the viewer's timezone
export function todayInBangkok() {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(new Date())
    .split('-')
    .map(Number)
  return { y, m, d }
}

const toDay = ({ y, m, d }) => Date.UTC(y, m - 1, d) / 86400000

export const daysBetween = (from, to) => Math.round(toDay(to) - toDay(from))

export function formatLongDate({ y, m, d }) {
  return new Intl.DateTimeFormat('th-TH', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)))
}
