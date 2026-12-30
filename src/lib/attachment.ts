import type { Attachment } from 'svelte/attachments'
import type { Callback } from './render'
import { register, unregister } from './state'

export interface Options {
	date: Date | number
	locale?: string
	live?: boolean
	render?: (node: HTMLElement, value: Parameters<Callback>[0]) => void
}

export function relativeTime(options: Options): Attachment<HTMLElement> {
	return (node) => {
		const render = options.render ?? ((node, { text }) => (node.textContent = text))
		const callback: Callback = (value) => render(node, value)
		const date = options.date
		const locale = options.locale ?? navigator.language
		const live = options.live ?? true

		register(node, date, locale, live, callback)

		return () => unregister(node)
	}
}
