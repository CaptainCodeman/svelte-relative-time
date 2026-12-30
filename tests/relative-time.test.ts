import { render } from 'svelte/server'
import RelativeTime, { register, unregister } from '../src/lib/index.ts'
import { render as renderRelative, type Callback } from '../src/lib/render.ts'

const now = 1_700_000_000_000
const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

test('public component promotes rounded units and rounds signed counts symmetrically', () => {
	const examples: Array<[number, number, Intl.RelativeTimeFormatUnit]> = [
		[3570e3, 1, 'hour'],
		[-3571e3, -1, 'hour'],
		[23.5 * 3600e3, 1, 'day'],
		[6.5 * 86400e3, 1, 'week'],
		[360 * 86400e3, 1, 'year'],
		[90e3, 2, 'minute'],
		[-90e3, -2, 'minute'],
		[29 * 86400e3, 4, 'week'],
		[-30 * 86400e3, -1, 'month']
	]
	const original = Date.now
	try {
		Date.now = () => now
		for (const locale of ['en', 'zh-CN']) {
			const localeFormatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
			for (const [offset, count, unit] of examples) {
				const date = locale === 'en' ? now + offset : new Date(now + offset)
				const { body } = render(RelativeTime, { props: { date, locale, live: false } })
				expect(
					body.replace(/<!--[\s\S]*?-->/g, '').trim(),
					locale + ': ' + offset
				).toBe('<span>' + localeFormatter.format(count, unit) + '</span>')
			}
		}
	} finally {
		Date.now = original
	}
})

function at(date: number, time: number) {
	let value: Parameters<Callback>[0] | undefined
	const next = renderRelative({ date, formatter, callback: result => (value = result) }, time)
	if (!value) throw new Error('render callback was not called')
	return { value, next }
}

test('callback seconds and counts are symmetric, including half seconds', () => {
	const examples: Array<[number, number, number, Intl.RelativeTimeFormatUnit]> = [
		[500, 1, 1, 'seconds'],
		[59_500, 60, 1, 'minutes'],
		[90_000, 90, 2, 'minutes'],
		[3570e3, 3570, 1, 'hours'],
		[30 * 86400e3, 30 * 86400, 1, 'months'],
		[345 * 86400e3, 345 * 86400, 1, 'years']
	]
	for (const [delta, seconds, count, units] of examples) {
		for (const sign of [-1, 1]) {
			const { value } = at(now + sign * delta, now)
			expect(value.seconds).toBe(sign * seconds)
			expect(value.count).toBe(sign * count)
			expect(value.units).toBe(units)
		}
	}
})

test('next update occurs at the first logical count or unit transition', () => {
	const examples: Array<[number, number]> = [
		[3570e3, 501],
		[-3569e3, 500],
		[90e3, 501],
		[-89e3, 500],
		[600e3, 30_501],
		[-600e3, 29_500],
		[30 * 86400e3, 501],
		[-(30 * 86400e3 - 1000), 500],
		[345 * 86400e3, 501],
		[100, 600],
		[0, 500]
	]
	for (const [offset, delay] of examples) {
		const date = now + offset
		const { value, next } = at(date, now)
		expect(next, 'offset ' + offset).toBe(now + delay)
		expect(next).toBeGreaterThan(now)
		expect(at(date, next - 1).value.text).toBe(value.text)
		expect(at(date, next).value.text).not.toBe(value.text)
	}
})

test('the public register function uses the shared one-second timer correctly', () => {
	const originalNow = Date.now
	const originalInterval = globalThis.setInterval
	const originalClear = globalThis.clearInterval
	let current = now
	let tick: (() => void) | undefined
	let timers = 0
	let clears = 0
	const future = {}
	const past = {}
	const a: number[] = []
	const b: number[] = []
	try {
		Date.now = () => current
		globalThis.setInterval = ((callback: () => void, ms?: number) => {
			expect(ms).toBe(1000)
			timers++
			tick = callback
			return 1
		}) as typeof setInterval
		globalThis.clearInterval = (() => { clears++ }) as typeof clearInterval
		register(future, now + 600e3, 'en', true, value => a.push(value.count))
		register(past, now - 600e3, 'en', true, value => b.push(value.count))
		expect(timers).toBe(1)
		expect(a).toEqual([10])
		expect(b).toEqual([-10])

		current = now + 29e3
		tick!()
		expect(a).toEqual([10])
		expect(b).toEqual([-10])

		current = now + 30e3
		tick!()
		expect(a).toEqual([10])
		expect(b).toEqual([-10, -11])

		current = now + 31e3
		tick!()
		expect(a).toEqual([10, 9])
		expect(b).toEqual([-10, -11])
	} finally {
		try {
			unregister(future)
			unregister(past)
			expect(clears).toBe(1)
		} finally {
			Date.now = originalNow
			globalThis.setInterval = originalInterval
			globalThis.clearInterval = originalClear
		}
	}
})
