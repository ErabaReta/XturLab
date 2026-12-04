<script lang="ts">
  import type { Snippet } from 'svelte';

  let { children, class: className = '' }: { children: Snippet; class?: string } = $props();
</script>

<div
  class="pointer-events-auto rounded-panel border border-panel-border bg-panel text-ink shadow-panel backdrop-blur-md {className}"
>
  {@render children()}
</div>
