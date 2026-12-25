import fs from 'node:fs'

// Pull the exact pure geometry function out of client.js so this test cannot drift from it.
const source = fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8')
const start = source.indexOf('    function resizeGeometry(')
if (start < 0) throw new Error('resizeGeometry not found in client.js')
let depth = 0
let opened = false
let end = -1
for (let index = start; index < source.length; index++) {
  if (source[index] === '{') { depth++; opened = true }
  else if (source[index] === '}') {
    depth--
    if (opened && depth === 0) { end = index + 1; break }
  }
}
if (end < 0) throw new Error('resizeGeometry closing brace not found')
const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max))
const viewport = { innerWidth: 1200, innerHeight: 800 }
const resizeGeometry = new Function('window', 'MIN_WIDTH', 'MIN_HEIGHT', 'VIEWPORT_MARGIN', 'clamp', `${source.slice(start, end)}\nreturn resizeGeometry`)(viewport, 264, 150, 8, clamp)

let failures = 0
function expect(name, actual, expected) {
  const a = JSON.stringify(actual)
  const e = JSON.stringify(expected)
  if (a === e) console.log('ok:', name)
  else { failures++; console.error('FAIL:', name, '\n  actual:  ', a, '\n  expected:', e) }
}

const base = { left: 100, top: 100, width: 272, height: 220 }
expect('SE grow', resizeGeometry(base, 'se', 50, 40), { x: 100, y: 100, width: 322, height: 260 })
expect('SE min size', resizeGeometry(base, 'se', -999, -999), { x: 100, y: 100, width: 264, height: 150 })
expect('NW grow keeps right/bottom', resizeGeometry(base, 'nw', -30, -20), { x: 70, y: 80, width: 302, height: 240 })
expect('NW shrink respects min', resizeGeometry(base, 'nw', 50, 50), { x: 108, y: 150, width: 264, height: 170 })
expect('NE clamped to viewport', resizeGeometry(base, 'ne', 2000, -2000), { x: 100, y: 8, width: 1092, height: 312 })
expect('SW clamped to viewport', resizeGeometry(base, 'sw', -2000, 2000), { x: 8, y: 100, width: 364, height: 692 })
expect('SE clamped to viewport', resizeGeometry(base, 'se', 2000, 2000), { x: 100, y: 100, width: 1092, height: 692 })

viewport.innerWidth = 400
viewport.innerHeight = 300
expect('small viewport shrinks limits', resizeGeometry(base, 'se', 1000, 1000), { x: 100, y: 100, width: 292, height: 192 })

if (failures > 0) process.exit(1)
console.log('all resize geometry cases pass')
