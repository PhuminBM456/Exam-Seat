import { useEffect, useMemo, useState } from 'react'
import {
  Alert, Box, Button, Chip, Container, CssBaseline, Divider, LinearProgress,
  Paper, Stack, TextField, ThemeProvider, Typography, createTheme, useMediaQuery,
} from '@mui/material'
import { daysBetween, formatLongDate, parseThaiDate, parseTime, todayInBangkok } from './dates.js'

const makeTheme = (mode) =>
  createTheme({
    palette: {
      mode,
      primary: { main: mode === 'dark' ? '#FF8A80' : '#B3261E' },
      background: mode === 'dark' ? { default: '#15171C', paper: '#1E2128' } : { default: '#F5F6F8', paper: '#FFFFFF' },
    },
    shape: { borderRadius: 6 },
    typography: {
      fontFamily: '"IBM Plex Sans Thai", system-ui, sans-serif',
      h1: { fontWeight: 700 },
    },
  })

function countdown(diff) {
  if (diff < 0) return { label: 'สอบแล้ว', color: 'default' }
  if (diff === 0) return { label: 'สอบวันนี้', color: 'error' }
  if (diff === 1) return { label: 'สอบพรุ่งนี้', color: 'error' }
  if (diff <= 3) return { label: `อีก ${diff} วัน`, color: 'warning' }
  return { label: `อีก ${diff} วัน`, color: 'primary' }
}

function Next({ exam }) {
  if (!exam) return null
  const big = exam.diff > 1
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 3.5 }, borderLeft: 6, borderLeftColor: 'primary.main' }}>
      <Typography color="text.secondary">วิชาถัดไป</Typography>
      <Stack direction="row" alignItems="baseline" spacing={1.5} sx={{ mt: 0.5 }} flexWrap="wrap">
        <Typography variant="h1" sx={{ fontSize: { xs: 56, sm: 80 }, lineHeight: 1, color: 'primary.main' }}>
          {big ? exam.diff : exam.diff === 1 ? 'พรุ่งนี้' : 'วันนี้'}
        </Typography>
        {big && <Typography variant="h5">วันก่อนสอบ</Typography>}
      </Stack>
      <Typography variant="h6" sx={{ mt: 2 }}>{exam.subject}</Typography>
      <Typography color="text.secondary">
        {formatLongDate(exam.dateObj)} เวลา {exam.time.start}–{exam.time.end} น. ห้อง {exam.room} อาคาร {exam.building}
      </Typography>
    </Paper>
  )
}

function ExamRow({ exam }) {
  const c = countdown(exam.diff)
  const past = exam.diff < 0
  return (
    <Paper variant="outlined" sx={{ p: 2.5, opacity: past ? 0.55 : 1 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
        <Box>
          <Typography variant="subtitle1" fontWeight={600}>{exam.subject}</Typography>
          <Typography variant="body2" color="text.secondary">0{exam.code} · ตอนเรียนที่ {exam.section}</Typography>
        </Box>
        <Chip label={c.label} color={c.color} size="small" variant={past ? 'outlined' : 'filled'} />
      </Stack>
      <Divider sx={{ my: 1.5 }} />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1.4fr 1fr 1fr' }, gap: 1.5 }}>
        <Field label="วันที่" value={formatLongDate(exam.dateObj)} />
        <Field label="เวลา" value={`${exam.time.start}–${exam.time.end} น.`} />
        <Field label="ห้อง" value={`${exam.room} (ชั้น ${exam.floor})`} />
        <Field label="อาคาร" value={exam.building} />
        <Field label="แถวที่นั่ง" value={exam.seatRow} />
        <Field label="ลำดับที่นั่ง" value={exam.seatNo} />
      </Box>
    </Paper>
  )
}

const Field = ({ label, value }) => (
  <Box>
    <Typography variant="caption" color="text.secondary">{label}</Typography>
    <Typography>{value}</Typography>
  </Box>
)

export default function App() {
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  const theme = useMemo(() => makeTheme(prefersDark ? 'dark' : 'light'), [prefersDark])

  const [id, setId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const search = async (value = id) => {
    const sid = value.trim()
    if (!/^\d{13}$/.test(sid)) {
      setError('กรอกรหัสนักศึกษา 13 หลักให้ครบ')
      return
    }
    setLoading(true)
    setError('')
    try {
      const r = await fetch(`/api/exam?id=${sid}`)
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'เกิดข้อผิดพลาด')
      setResult(data)
      try { localStorage.setItem('exam-id', sid) } catch { /* ignore */ }
    } catch (e) {
      setResult(null)
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('id')
    let saved = ''
    try { saved = localStorage.getItem('exam-id') || '' } catch { /* ignore */ }
    const initial = fromUrl || saved
    if (initial) { setId(initial); search(initial) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const exams = useMemo(() => {
    if (!result) return []
    const today = todayInBangkok()
    return result.exams
      .map((e) => {
        const dateObj = parseThaiDate(e.date)
        return { ...e, dateObj, time: parseTime(e.time), diff: dateObj ? daysBetween(today, dateObj) : 9999 }
      })
      .sort((a, b) => a.diff - b.diff || a.time.start.localeCompare(b.time.start))
  }, [result])

  const next = exams.find((e) => e.diff >= 0)

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Container maxWidth="sm" sx={{ py: { xs: 3, sm: 6 } }}>
        <Typography variant="h4" fontWeight={700}>ตารางสอบของฉัน</Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>กรอกรหัสนักศึกษาเพื่อดูวิชา วัน เวลา ห้องสอบ และจำนวนวันที่เหลือ</Typography>

        <Stack direction="row" spacing={1} component="div">
          <TextField
            fullWidth
            label="รหัสนักศึกษา"
            value={id}
            onChange={(e) => setId(e.target.value.replace(/\D/g, '').slice(0, 13))}
            onKeyDown={(e) => e.key === 'Enter' && search()}
            slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 13 } }}
          />
          <Button variant="contained" disableElevation onClick={() => search()} disabled={loading} sx={{ px: 3, whiteSpace: 'nowrap' }}>
            ค้นหา
          </Button>
        </Stack>
        {loading && <LinearProgress sx={{ mt: 1 }} />}
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}

        {result && (
          <Stack spacing={2} sx={{ mt: 4 }}>
            {result.name && <Typography color="text.secondary">ตารางสอบของคุณ {result.name}</Typography>}
            {exams.length === 0 ? (
              <Alert severity="info">
                ไม่พบรายชื่อเข้าสอบของรหัสนี้ ถ้าไม่มีรายชื่อให้ยื่นคำร้องขอเข้าสอบตามประกาศของคณะ
              </Alert>
            ) : (
              <>
                <Next exam={next} />
                {exams.map((e) => <ExamRow key={e.code + e.date} exam={e} />)}
              </>
            )}
          </Stack>
        )}

        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 5 }}>
          ข้อมูลดึงจากระบบประกาศที่นั่งสอบของมหาวิทยาลัยโดยตรง ควรตรวจสอบกับประกาศทางการอีกครั้งก่อนวันสอบ
        </Typography>
      </Container>
    </ThemeProvider>
  )
}
