/**
 * Copy-to-clipboard for `[data-copy]` buttons.
 *
 * Deliberately a real `<button>` sitting beside a real `mailto:` link, rather
 * than one link that both copies and navigates. Hijacking a link's click is
 * surprising, the confirmation is invisible once the mail client takes focus,
 * and it breaks middle-click and right-click. Two controls, both honest.
 */
const RESTORE_MS = 1600;

document.addEventListener('click', (event) => {
  const target = event.target as Element | null;
  const button = target?.closest<HTMLElement>('[data-copy]');
  if (!button) return;

  const value = button.dataset.copy;
  if (!value) return;

  // Absent on insecure origins. Leave the button inert rather than throwing —
  // the address is visible and selectable right next to it either way.
  if (!navigator.clipboard) return;

  void navigator.clipboard.writeText(value).then(() => {
    const label = button.querySelector<HTMLElement>('[data-copy-label]') ?? button;
    if (label.dataset.busy) return;

    const original = label.textContent ?? '';
    label.dataset.busy = '1';
    label.textContent = 'Copied';

    window.setTimeout(() => {
      label.textContent = original;
      delete label.dataset.busy;
    }, RESTORE_MS);
  });
});

export {};
