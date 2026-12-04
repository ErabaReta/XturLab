<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  type Props = HTMLButtonAttributes & {
    children: Snippet;
    variant?: 'primary' | 'ghost';
  };

  let {
    children,
    variant = 'primary',
    class: className = '',
    type = 'button',
    ...rest
  }: Props = $props();
</script>

<button
  {type}
  {...rest}
  class="inline-flex min-h-touch items-center justify-center rounded-control px-4 text-sm font-medium transition-colors duration-200 ease-ui focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-default disabled:opacity-60 {variant ===
  'primary'
    ? 'bg-accent text-accent-ink hover:brightness-110'
    : 'bg-transparent text-ink hover:bg-field'} {className}"
>
  {@render children()}
</button>
