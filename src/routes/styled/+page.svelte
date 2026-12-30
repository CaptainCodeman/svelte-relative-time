<script lang="ts">
	import { relativeTime, type Callback } from '#lib'

	const deltas = [100000000000, 10000000000, 1000000000, 100000000, 10000000, 100000, 90000, 80000, 70000, 60000, 50000, 40000, 30000, 20000, 10000]

	const now = Date.now()
	const locale = 'en'

	function render(node: HTMLElement, { text, count, units }: Parameters<Callback>[0]) {
		node.textContent = text
		node.dataset.count = String(count)
		node.dataset.units = units
	}
</script>

<div class="stamps">
	<p class="mt-4 text-sm">
		You opened this page
		<span class="font-semibold" {@attach relativeTime({ date: Date.now(), locale, render })}></span>
	</p>

	<h2 class="mt-4 text-sm">With time set to "now":</h2>

	<ul class="mt-4 ml-6 space-y-1 text-sm list-disc">
		{#each deltas as delta, i}
			<li><span class="inline-block w-48">+ {delta / 1000} seconds:</span><span {@attach relativeTime({ date: now + delta, locale, render })}></span></li>
		{/each}

		<li><span class="inline-block w-48">+ 0 seconds</span><span {@attach relativeTime({ date: now, locale, render })}></span></li>

		{#each deltas.reverse() as delta, i}
			<li><span class="inline-block w-48">- {delta / 1000} seconds:</span><span {@attach relativeTime({ date: now - delta, locale, render })}></span></li>
		{/each}
	</ul>
</div>

<style>
	.stamps :global {
		span[data-units] {
			--after: #43e5a0;
			--before: #e54343;
			--base: var(--after);
			color: color-mix(in oklch, var(--base), black var(--shade));

			&[data-count^="-"] {
				--base: var(--before);
			}
		}

		span[data-units="seconds"] {
			--shade: 72%;
		}
		span[data-units="minutes"] {
			--shade: 60%;
		}
		span[data-units="hours"] {
			--shade: 48%;
		}
		span[data-units="days"] {
			--shade: 36%;
		}
		span[data-units="weeks"] {
			--shade: 24%;
		}
		span[data-units="months"] {
			--shade: 12%;
		}
		span[data-units="years"] {
			--shade: 0%;
		}
	}
</style>
