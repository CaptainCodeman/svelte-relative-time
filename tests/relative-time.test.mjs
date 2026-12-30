// Run after building the package: pnpm run package && node --test tests/relative-time.test.mjs
import assert from 'node:assert/strict'
import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { render as renderRelative } from '../dist/render.js'

const project = fileURLToPath(new URL('../', import.meta.url))
const now = 1_700_000_000_000
const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
let fixture
let server
let render
let api

before(async () => {
	// Use the actual packaged public entry, in an ordinary Vite consumer.
	// Its temporary TS config is independent of the demo's SvelteKit config.
	fixture = await mkdtemp(join(project, '.relative-time-test-'))
	await cp(join(project, 'dist'), join(fixture, 'dist'), { recursive: true })
	await writeFile(join(fixture, 'tsconfig.json'), '{}')
	server = await createServer({
		root: fixture,
		configFile: false,
		plugins: [svelte({ configFile: false })],
		server: { middlewareMode: true, hmr: false },
		appType: 'custom',
		logLevel: 'silent'
	})
	;({ render } = await server.ssrLoadModule('svelte/server'))
	api = await server.ssrLoadModule('/dist/index.js')
})

after(async () => {
	if (server) await server.close()
	if (fixture) await rm(fixture, { recursive: true, force: true })
})

test('public component promotes rounded units and rounds signed counts symmetrically', () => {
	const examples = [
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
				const { body } = render(api.default, { props: { date, locale, live: false } })
				assert.equal(
					body.replace(/<!--[\s\S]*?-->/g, '').trim(),
					'<span>' + localeFormatter.format(count, unit) + '</span>',
					locale + ': ' + offset
				)
			}
		}
	} finally {
		Date.now = original
	}
})

function at(date, time) {
	let value
	const next = renderRelative({ date, formatter, callback: result => (value = result) }, time)
	return { value, next }
}

test('callback seconds and counts are symmetric, including half seconds', () => {
	for (const [delta, seconds, count, units] of [
		[500, 1, 1, 'seconds'],
		[59_500, 60, 1, 'minutes'],
		[90_000, 90, 2, 'minutes'],
		[3570e3, 3570, 1, 'hours'],
		[30 * 86400e3, 30 * 86400, 1, 'months'],
		[345 * 86400e3, 345 * 86400, 1, 'years']
	]) {
		for (const sign of [-1, 1]) {
			const { value } = at(now + sign * delta, now)
			assert.equal(value.seconds, sign * seconds)
			assert.equal(value.count, sign * count)
			assert.equal(value.units, units)
		}
	}
})

test('next update occurs at the first logical count or unit transition', () => {
	for (const [offset, delay] of [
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
	]) {
		const date = now + offset
		const { value, next } = at(date, now)
		assert.equal(next, now + delay, 'offset ' + offset)
		assert.ok(next > now)
		assert.equal(at(date, next - 1).value.text, value.text)
		assert.notEqual(at(date, next).value.text, value.text)
	}
})

test('the public register function uses the shared one-second timer correctly', () => {
	const originalNow = Date.now
	const originalInterval = globalThis.setInterval
	const originalClear = globalThis.clearInterval
	let current = now
	let tick
	let timers = 0
	let clears = 0
	const future = {}
	const past = {}
	const a = []
	const b = []
	try {
		Date.now = () => current
		globalThis.setInterval = (callback, ms) => {
			assert.equal(ms, 1000)
			timers++
			tick = callback
			return 1
		}
		globalThis.clearInterval = () => { clears++ }
		api.register(future, now + 600e3, 'en', true, value => a.push(value.count))
		api.register(past, now - 600e3, 'en', true, value => b.push(value.count))
		assert.equal(timers, 1)
		assert.deepEqual(a, [10])
		assert.deepEqual(b, [-10])

		current = now + 29e3
		tick()
		assert.deepEqual(a, [10])
		assert.deepEqual(b, [-10])

		current = now + 30e3
		tick()
		assert.deepEqual(a, [10])
		assert.deepEqual(b, [-10, -11])

		current = now + 31e3
		tick()
		assert.deepEqual(a, [10, 9])
		assert.deepEqual(b, [-10, -11])
	} finally {
		try {
			api.unregister(future)
			api.unregister(past)
			assert.equal(clears, 1)
		} finally {
			Date.now = originalNow
			globalThis.setInterval = originalInterval
			globalThis.clearInterval = originalClear
		}
	}
})
