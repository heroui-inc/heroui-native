import { PortalScope } from 'heroui-native';
import ModalAlignmentFixture from './modal-alignment';

/**
 * F4 (v2) — the FormSheet alignment fixture wrapped in `PortalScope`, the
 * documented setup for overlays inside native modals. Overlays render into
 * the scope's host, in the formSheet's coordinate space, with no `offset`.
 *
 * Registered with `presentation: 'formSheet'` in `(home)/_layout.tsx`.
 */
export default function ModalAlignmentScopedFixture() {
  return (
    <PortalScope>
      <ModalAlignmentFixture />
    </PortalScope>
  );
}
