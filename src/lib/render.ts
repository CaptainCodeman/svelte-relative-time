export type Callback = (result: { seconds: number; count: number; units: Intl.RelativeTimeFormatUnit; text: string }) => void

export interface RenderState {
	date: Date | number
	callback: Callback
	formatter: Intl.RelativeTimeFormat
}

// Unit lengths (seconds), kept separate from the points where the display changes unit.
const divisors = [1, 60, 3600, 86400, 86400 * 7, 86400 * 30, 86400 * 365]

// Advance once the rounded count reaches 60 minutes, 24 hours, 7 days or
// 12 months. Four weeks can still be displayed until the 30-day cutoff.
const cutoffs = [60, 59.5 * 60, 23.5 * 3600, 6.5 * 86400, 30 * 86400, 11.5 * 30 * 86400, Infinity]

// Array equivalent to the above but in the string representation of the units
const formatUnits: Intl.RelativeTimeFormatUnit[] = ['seconds', 'minutes', 'hours', 'days', 'weeks', 'months', 'years']

// function to render relative time into
export function render(state: RenderState, now: number) {
	const { date, callback, formatter } = state

	// Allow dates or times to be passed
	const timeMs = typeof date === 'number' ? date : date.getTime()

	// Get the amount of seconds between the given date and now
	const delta = timeMs - now
	const sign = Math.sign(delta)
	const absoluteSeconds = Math.round(Math.abs(delta) / 1000)
	const seconds = sign * absoluteSeconds

	const unitIndex = cutoffs.findIndex(cutoff => cutoff > absoluteSeconds)
	const units = formatUnits[unitIndex]
	const divisor = divisors[unitIndex]
	const magnitude = Math.round(absoluteSeconds / divisor)
	const count = sign * magnitude

	// Intl.RelativeTimeFormat do its magic
	callback({ seconds, count, units, text: formatter.format(count, units) })

	// Seconds are rounded first, so a given absolute second starts 500ms
	// before its whole-second boundary. A time in the past moves away from
	// zero; a time in the future moves towards it. Choose whichever of the
	// next count or unit boundaries comes first.
	if (delta <= 0) {
		const next = Math.min(Math.ceil((magnitude + 0.5) * divisor), cutoffs[unitIndex])
		return Math.ceil(timeMs + next * 1000 - 500)
	}

	// The display remains “now” across zero until it becomes one second ago.
	if (!magnitude) {
		return Math.ceil(timeMs + 500)
	}

	const previous = Math.max(Math.ceil((magnitude - 0.5) * divisor), cutoffs[unitIndex - 1] ?? 0)
	// In the future, the boundary itself still rounds up; cross it strictly
	// rather than scheduling another evaluation at the current instant.
	return Math.floor(timeMs - previous * 1000 + 500) + 1
}
