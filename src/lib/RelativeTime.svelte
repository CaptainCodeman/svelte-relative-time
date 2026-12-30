<script lang="ts">
	import { onDestroy } from 'svelte'
	import { register, unregister } from './state'

	let {
		date,
		locale,
		live = true,
		class: className
	}: {
		date: Date | number
		locale: string
		live?: boolean
		class?: string
	} = $props()

	let instance = new Object()
	let text = $state('')

	function update() {
		register(instance, date, locale, live, value => ({ text } = value))
	}

	update()

	$effect(() => {
		update()
	})

	onDestroy(() => unregister(instance))
</script>

<span class={className}>{text}</span>
