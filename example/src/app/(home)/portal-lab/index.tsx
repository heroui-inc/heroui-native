import { Link } from 'expo-router';
import { Button } from 'heroui-native';
import { View } from 'react-native';
import { LabScreen } from '../../../components/portal-lab/lab-screen';

/**
 * Portal lab: QA fixtures for the portal → react-native-teleport migration.
 * Each fixture is its own route so argent e2e tests can deep-link to an
 * isolated start state (`herouinativeoss://portal-lab/<fixture>`).
 */
const FIXTURES = [
  { href: '/portal-lab/dialog-basic', label: 'Dialog basics' },
  { href: '/portal-lab/placement', label: 'Placement and RTL scope' },
  { href: '/portal-lab/select-scroll', label: 'Select scroll' },
  {
    href: '/portal-lab/bottom-sheet-presentation',
    label: 'Bottom-sheet presentation',
  },
  { href: '/portal-lab/above-sheet', label: 'Above a native sheet' },
  { href: '/portal-lab/context', label: 'Context continuity' },
  {
    href: '/portal-lab/context-dialog',
    label: 'Dialog context persistence',
  },
  { href: '/portal-lab/controlled-input', label: 'Controlled input' },
  { href: '/portal-lab/stacking', label: 'Stacking' },
  { href: '/portal-lab/state-preservation', label: 'State preservation' },
  { href: '/portal-lab/many-idle', label: 'Many idle overlays' },
  { href: '/portal-lab/rn-modal', label: 'RN Modal' },
  { href: '/portal-lab/padded-scroll', label: 'Padded ScrollView' },
  { href: '/portal-lab/navigation', label: 'Navigation while open' },
  { href: '/portal-lab/rapid-toggle', label: 'Rapid toggle' },
  { href: '/portal-lab/missing-host', label: 'Missing host' },
  { href: '/portal-lab/modal-alignment', label: 'FormSheet alignment' },
  {
    href: '/portal-lab/modal-alignment-scoped',
    label: 'FormSheet alignment (PortalScope)',
  },
] as const;

export default function PortalLabIndexScreen() {
  return (
    <LabScreen
      id="index"
      title="Portal lab"
      description="QA fixtures for portal and overlay behaviour."
      scroll
    >
      <View className="gap-3">
        {FIXTURES.map((fixture) => {
          const slug = fixture.href.split('/').pop();
          return (
            <Link key={fixture.href} href={fixture.href} asChild>
              <Button testID={`portal-lab-link-${slug}`} variant="secondary">
                {fixture.label}
              </Button>
            </Link>
          );
        })}
      </View>
    </LabScreen>
  );
}
