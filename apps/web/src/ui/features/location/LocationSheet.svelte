<script lang="ts">
  import { fly } from 'svelte/transition';
  import { t, type MessageKey } from '../../../i18n';
  import type { UiActions } from '../../actions';
  import { Button, Panel } from '../../components';
  import { observerToDegrees } from '../../format';
  import { observerState, statusState, type LocationIssue } from '../../state';
  import ManualLocationForm from './ManualLocationForm.svelte';

  let { actions }: { actions: UiActions } = $props();

  const issueKey: Record<LocationIssue, MessageKey> = {
    denied: 'location.denied',
    unavailable: 'location.unavailable',
    timeout: 'location.timeout',
    unsupported: 'location.unsupported',
    insecure: 'location.insecure',
  };

  let manualRequested = $state(false);
  // A failed device request opens the manual form automatically.
  const showManual = $derived(manualRequested || statusState.locationIssue !== null);
  const locating = $derived(statusState.phase === 'locating');
  const canCancel = $derived(observerState.observer !== null);
  const initial = $derived(
    observerState.observer ? observerToDegrees(observerState.observer) : null,
  );

  function close(): void {
    statusState.locationSheetOpen = false;
    statusState.locationIssue = null;
  }
</script>

<div
  class="pointer-events-none fixed inset-x-0 bottom-0 flex justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:inset-x-auto md:start-4 md:bottom-4 md:p-0"
  transition:fly={{ y: 24, duration: 200 }}
>
  <Panel class="w-full max-w-md p-5">
    <section aria-labelledby="location-title">
      <h2 id="location-title" class="text-lg font-semibold">{t('location.title')}</h2>
      <p class="mt-1 text-sm text-ink-muted">{t('location.explain')}</p>

      {#if statusState.locationIssue}
        <p class="mt-3 text-sm text-warn" role="alert">{t(issueKey[statusState.locationIssue])}</p>
      {/if}

      <div class="mt-4 flex flex-wrap gap-2">
        <Button
          onclick={() => actions.useDeviceLocation()}
          disabled={locating}
          aria-busy={locating}
        >
          {locating ? t('location.locating') : t('location.useDevice')}
        </Button>
        {#if !showManual}
          <Button variant="ghost" onclick={() => (manualRequested = true)}>
            {t('location.enterManually')}
          </Button>
        {/if}
        {#if canCancel}
          <Button variant="ghost" class="ms-auto" onclick={close}>{t('location.cancel')}</Button>
        {/if}
      </div>

      {#if showManual}
        <ManualLocationForm
          {initial}
          onSubmit={(lat, lon) => actions.useManualLocation(lat, lon)}
        />
      {/if}
    </section>
  </Panel>
</div>
