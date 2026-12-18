// Vercel Serverless Function: GET /api/exam?id=<student id>
const SOURCE = 'http://www.scibase.kmutnb.ac.th/examroom/datatrain.php?IDcard='

const stripTags = (s) =>
  s
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()

function decode(buffer, contentType = '') {
  const m = /charset=([\w-]+)/i.exec(contentType)
  const tryLabels = [m && m[1], 'utf-8', 'windows-874'].filter(Boolean)
  for (const label of tryLabels) {
    try {
      const text = new TextDecoder(label, { fatal: label.toLowerCase() === 'utf-8' }).decode(buffer)
      return text
    } catch {
      /* try next */
    }
  }
  return new TextDecoder('utf-8').decode(buffer)
}

function parse(html) {
  const caption = /<caption[^>]*>([\s\S]*?)<\/caption>/i.exec(html)
  const nameMatch = caption && /<font[^>]*color=["']?#0000FF["']?[^>]*>([\s\S]*?)<\/font>/i.exec(caption[1])
  const name = nameMatch ? stripTags(nameMatch[1]).replace(/^คุณ\s*/, '') : null

  const exams = []
  const rows = html.match(/<tr[\s\S]*?<\/tr>/gi) || []
  for (const row of rows) {
    if (/<th/i.test(row)) continue
    const cells = (row.match(/<td[\s\S]*?<\/td>/gi) || []).map(stripTags)
    if (cells.length < 10) continue
    const [date, time, code, subject, section, seatRow, seatNo, room, floor, building] = cells
    exams.push({ date, time, code, subject, section, seatRow, seatNo, room, floor, building })
  }
  return { name, exams }
}

export default async function handler(req, res) {
  const id = String(req.query.id || '').trim()
  if (!/^\d{8,15}$/.test(id)) {
    return res.status(400).json({ error: 'รหัสนักศึกษาต้องเป็นตัวเลข 13 หลัก' })
  }
  try {
    const upstream = await fetch(SOURCE + encodeURIComponent(id), {
      signal: AbortSignal.timeout(10000),
    })
    if (!upstream.ok) throw new Error(`upstream ${upstream.status}`)
    const html = decode(await upstream.arrayBuffer(), upstream.headers.get('content-type') || '')
    const { name, exams } = parse(html)
    res.setHeader('Cache-Control', 'no-store')
    return res.status(200).json({ name, exams })
  } catch (e) {
    return res.status(502).json({ error: 'ดึงข้อมูลจากเว็บมหาวิทยาลัยไม่สำเร็จ ลองใหม่อีกครั้ง' })
  }
}
