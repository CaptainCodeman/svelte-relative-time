<script>
	import '../app.css'

	let { children } = $props()
</script>

<main class="m-4">
	<h1 class="text-gray-700 tracking-tighter font-bold text-2xl">Svelte Relative Time</h1>
	<p class="mt-2 text-sm text-gray-600">Lightwight relative-time display available as a Svelte attachment or Component</p>

	{@render children()}
</main>
