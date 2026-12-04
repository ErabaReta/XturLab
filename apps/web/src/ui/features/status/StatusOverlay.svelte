<script lang="ts">
  import { t, type MessageKey } from '../../../i18n';
  import { Panel } from '../../components';
  import { formatLocalDate, formatLocalTime, formatObserver, formatUtcTime } from '../../format';
  import { clockState, observerState, statusState } from '../../state';

  const statusKey: MessageKey = $derived.by(() => {
    if (statusState.render === 'contextLost') return 'status.renderLost';
    if (statusState.phase === 'ready') return 'status.ready';
    if (statusState.phase === 'needLocation') return 'status.needLocation';
    return 'status.locating';
  });

  const sourceKey: Record<'gps' | 'manual' | 'session', MessageKey> = {
    gps: 'location.source.gps',
    manual: 'location.source.manual',
    session: 'location.source.session',
  };

  function openLocationSheet(): void {
    statusState.locationSheetOpen = true;
  }
</script>

<Panel class="max-w-[calc(100vw-2rem)] px-4 py-3 text-sm">
  <p class="flex flex-wrap items-baseline gap-x-2">
    <span class="sr-only">{t('overlay.time')}</span>
    <span class="text-base font-semibold tabular-nums">
      {formatLocalTime(clockState.displayTimeUtcMs)}
    </span>
    <span class="text-ink-muted tabular-nums">
      {formatLocalDate(clockState.displayTimeUtcMs)} · {formatUtcTime(clockState.displayTimeUtcMs)}
      {t('overlay.utc')}
    </span>
  </p>
  {#if observerState.observer}
    <button
      type="button"
      class="-mx-2 flex min-h-touch items-center rounded-control px-2 text-start text-ink-muted tabular-nums transition-colors duration-200 hover:bg-field hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
      aria-label={t('location.change')}
      onclick={openLocationSheet}
    >
      <span class="sr-only">{t('overlay.location')}:</span>
      {formatObserver(observerState.observer)} · {t(sourceKey[observerState.observer.source])}
    </button>
  {/if}
  <p class="text-ink-muted" role="status" aria-live="polite">{t(statusKey)}</p>
</Panel>
