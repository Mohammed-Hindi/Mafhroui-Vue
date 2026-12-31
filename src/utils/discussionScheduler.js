const STEP = 5
const LATEST_END = 20 * 60

export const overlaps = (aStart, aEnd, bStart, bEnd) => aStart < bEnd && bStart < aEnd

export function buildSchedule({ rows, examiners, roomsOf, roomWindow, breakRange = null, taken = [] }) {
  const placed = new Map()
  const extended = {}
  const load = Object.fromEntries(examiners.map((id) => [id, 0]))
  const busy = new Map()
  const people = new Map()
  const own = new Map()
  const at = (map, key, make) => map.get(key) || map.set(key, make()).get(key)
  const free = (key, a, b) => !(busy.get(key) || []).some(([x, y]) => overlaps(a, b, x, y))
  const inRoom = (date, room) => at(people, `${date}|${room}`, () => ({ examiners: new Set(), supervisors: new Set() }))

  const book = ({ date, room, start, end, supId, examiners: who }) => {
    at(busy, `${date}|room|${room}`, () => []).push([start, end])
    if (supId) {
      at(busy, `${date}|own|${supId}`, () => []).push([start, end])
      inRoom(date, room).supervisors.add(supId)
    }
    who.forEach((id) => {
      at(busy, `${date}|examines|${id}`, () => []).push([start, end])
      inRoom(date, room).examiners.add(id)
      if (id in load) load[id] += 1
    })
  }

  const pickExaminers = (row, room, a, b, waiting, separate) => {
    const { date, supId } = row
    const here = inRoom(date, room)
    if (!free(`${date}|examines|${supId}`, a, b) || (separate && here.examiners.has(supId))) return null
    const blocks = (id) => (here.examiners.has(id) ? 0 : waiting.has(id) ? 2 : 0) || (unplaced(date, id) ? 1 : 0)
    const available = examiners
      .filter((id) => id !== supId && free(`${date}|examines|${id}`, a, b) && free(`${date}|own|${id}`, a, b) && !(separate && here.supervisors.has(id)))
      .sort((x, y) => blocks(x) - blocks(y) || load[x] - load[y])
    return available.length < 2 ? null : available.slice(0, 2)
  }

  const unplaced = (date, supId) => (own.get(`${date}|${supId}`) || []).some((id) => !placed.has(id))

  const windowOf = (room, region) => {
    const [from, to] = roomWindow(room, region)
    return [from, to + (extended[region] || 0)]
  }

  const fillRoom = (pool, room, region, separate) => {
    const { date } = pool[0]
    const [from, to] = windowOf(room, region)
    let time = from
    while (pool.length && time < to) {
      const waiting = new Set(pool.map((r) => r.supId))
      let next = time + STEP
      for (const [index, row] of pool.entries()) {
        const end = time + row.duration
        if (end > to || (breakRange && overlaps(time, end, ...breakRange)) || !free(`${date}|room|${room}`, time, end)) continue
        const who = pickExaminers(row, room, time, end, waiting, separate)
        if (!who) continue
        book({ date, room, start: time, end, supId: row.supId, examiners: who })
        placed.set(row.id, { room, start: time, examiners: who })
        pool.splice(index, 1)
        next = end
        break
      }
      time = next
    }
  }

  taken.forEach(book)

  const pools = new Map()
  rows.forEach((row) => {
    at(pools, `${row.date}|${row.region}`, () => []).push(row)
    at(own, `${row.date}|${row.supId}`, () => []).push(row.id)
  })

  pools.forEach((pool) => {
    const { region } = pool[0]
    const rooms = roomsOf(region)
    const pass = () => [true, false].forEach((separate) => rooms.forEach((room) => pool.length && fillRoom(pool, room, region, separate)))
    pass()
    while (pool.length && rooms.some((room) => windowOf(room, region)[1] < LATEST_END)) {
      extended[region] = (extended[region] || 0) + Math.max(...pool.map((r) => r.duration))
      pass()
    }
  })

  return { placed, extended }
}

export function sameRoomPairs(rows) {
  const pairs = []
  rows.forEach((own) => rows.forEach((other) => {
    if (own !== other && own.date === other.date && own.room && own.room === other.room && other.examiners.includes(own.supId)) pairs.push({ own, other })
  }))
  return pairs
}
