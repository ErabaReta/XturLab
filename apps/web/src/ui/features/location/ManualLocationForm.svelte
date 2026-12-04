<script lang="ts">
  import { isValidLatLonDeg } from '@core';
  import { t } from '../../../i18n';
  import { Button } from '../../components';

  let {
    initial,
    onSubmit,
  }: {
    initial: { latDeg: number; lonDeg: number } | null;
    onSubmit: (latDeg: number, lonDeg: number) => void;
  } = $props();

  // Text fields, seeded once from the current location (if any).
  let latText = $state('');
  let lonText = $state('');
  let showError = $state(false);
  let seeded = false;
  $effect.pre(() => {
    if (seeded) return;
    seeded = true;
    if (initial) {
      latText = initial.latDeg.toFixed(4);
      lonText = initial.lonDeg.toFixed(4);
    }
  });

  /** Accepts "48,85", "−2.3" (Unicode minus) and spaces. */
  function parse(text: string): number {
    const cleaned = text.trim().replace(',', '.').replace('−', '-');
    return cleaned === '' ? Number.NaN : Number(cleaned);
  }

  const latDeg = $derived(parse(latText));
  const lonDeg = $derived(parse(lonText));
  const valid = $derived(isValidLatLonDeg(latDeg, lonDeg));

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    if (!valid) {
      showError = true;
      return;
    }
    onSubmit(latDeg, lonDeg);
  }
</script>

<form class="mt-3 grid gap-3" onsubmit={submit} novalidate>
  <div class="grid grid-cols-2 gap-3">
    <label class="grid gap-1 text-sm">
      <span>{t('location.latitude')}</span>
      <input
        class="min-h-touch w-full min-w-0 rounded-control border border-panel-border bg-field px-3 text-ink tabular-nums focus-visible:outline-2 focus-visible:outline-accent"
        inputmode="decimal"
        autocomplete="off"
        name="latitude"
        bind:value={latText}
        aria-invalid={showError && !valid}
      />
      <span class="text-xs text-ink-muted">{t('location.latHint')}</span>
    </label>
    <label class="grid gap-1 text-sm">
      <span>{t('location.longitude')}</span>
      <input
        class="min-h-touch w-full min-w-0 rounded-control border border-panel-border bg-field px-3 text-ink tabular-nums focus-visible:outline-2 focus-visible:outline-accent"
        inputmode="decimal"
        autocomplete="off"
        name="longitude"
        bind:value={lonText}
        aria-invalid={showError && !valid}
      />
      <span class="text-xs text-ink-muted">{t('location.lonHint')}</span>
    </label>
  </div>
  {#if showError && !valid}
    <p class="text-sm text-danger" role="alert">{t('location.invalid')}</p>
  {/if}
  <Button type="submit">{t('location.save')}</Button>
</form>
