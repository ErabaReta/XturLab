<script lang="ts">
  import { t } from '../i18n';
  import type { UiActions } from './actions';
  import { Panel } from './components';
  import { LocationSheet } from './features/location';
  import { StatusOverlay } from './features/status';
  import { statusState } from './state';

  let { actions }: { actions: UiActions } = $props();

  const showLocationSheet = $derived(
    statusState.phase === 'needLocation' ||
      statusState.phase === 'locating' ||
      statusState.locationSheetOpen,
  );
</script>

<!-- Overlay: lets touches through to the sky except on panels. -->
<div class="pointer-events-none fixed inset-0">
  <div class="absolute start-4 top-[max(1rem,env(safe-area-inset-top))]">
    <svelte:boundary onerror={(e) => actions.reportError('ui: status', e)}>
      <StatusOverlay />
    </svelte:boundary>
  </div>

  {#if statusState.render === 'webglUnavailable'}
    <div class="absolute inset-0 grid place-items-center p-6">
      <Panel class="max-w-sm p-5 text-center">
        <p role="alert">{t('status.webglUnavailable')}</p>
      </Panel>
    </div>
  {/if}

  {#if showLocationSheet}
    <svelte:boundary onerror={(e) => actions.reportError('ui: location', e)}>
      <LocationSheet {actions} />
    </svelte:boundary>
  {/if}
</div>
