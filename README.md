# svelte-relative-time

Tiny Svelte attachment (620 byte) and Component to render relative times.

Based partly on [Fast and Light Relative Time Strings in JS by Steve Sewell](https://www.builder.io/blog/relative-time) with output rounded to the nearest unit and live updates with a single interval timer.

## Features

- ✅ Attachment version is only 1006 bytes minified / 620 bytes gzipped
- ✅ Component version enables SSR
- ✅ Live updates by default (can be disabled)
- ✅ Uses single interval timer for updating all components
- ✅ Lightweight and GC friendly (single `Intl.RelativeTimeFormat` used per locale)
- ✅ Instance updates scheduled for new visible change
- ✅ Instance updates synchronized so all happen together

## Usage

Install using your package manager of choice:

    pnpm i svelte-relative-time

### {@attach} Attachment Version

The attachment version only runs on the client so it suitable for Single Page Apps or when Server Side Rendering of timestamps isn't important.

Requires Svelte 5.29 or later.

#### Import the attachment:

```ts
import { relativeTime } from 'svelte-relative-time'
```

#### Apply to any HTML Element — the element's `.textContent` will be set to the timestamp:

```svelte
<span {@attach relativeTime(options)}></span>
```

Options include:

- `date` the Date or number to base the relative time on
- `locale` the locale to use - defaults to browser default (`window.navigator.language`)
- `live` whether to update live - defaults to true
- `render` optional function to render the node - defaults to setting `.textContent`

#### Custom Usage

If you need to apply additional styling based on the relative time, pass a `render` function. It receives the element together with the formatted `text`, `seconds`, `count`, and `units` values, which you can use for CSS or other DOM output. Checkout the "styled" route for an example.

```svelte
<span {@attach relativeTime({
	...options,
	render: (node, { text, count, units }) => {
		node.textContent = text
		node.dataset.count = String(count)
		node.dataset.units = units
	}
})}></span>
```

### Component Version

The Component version can be used for Server Side Rendering, but will require the locale to be set. See how to [synchronize locale between client and server when using SvelteKit](https://www.captaincodeman.com/internationalization-formatting-with-intl-ssr-sveltekit).

#### Import the component:

```ts
import RelativeTime from 'svelte-relative-time'

const date = Date.now()
const locale = 'en' // see note about on how to avoid hard coding this for SSR
```

#### Include Component with Properties:

```svelte
<RelativeTime class="font-semibold" {date} {locale} />
```

## Performance

The package is designed to be as lightweight as possible. A single timer is used (which only runs when there are any instances requiring live updates), a single `Intl.RelativeTimeFormat` instance per locale is created and re-used, and instances are only re-evaluated when their displayed value will next change. So even with thousands of instances shouldn't cause performance issues.
