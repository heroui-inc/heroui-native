/**
 * Each `SpinnerIcon` must reference its own gradients: on web, SVG ids are
 * global to the document
 * (https://github.com/heroui-inc/heroui-native/issues/540).
 */
import { render, screen } from '@testing-library/react-native';
import { SpinnerIcon } from '../components/spinner/spinner-icon';

const mockUseId = jest.fn<string, []>();

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useId: () => mockUseId(),
}));

// Only the rendered host tree is inspected, so host names are enough.
jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  Defs: 'Defs',
  G: 'G',
  LinearGradient: 'LinearGradient',
  Path: 'Path',
  Stop: 'Stop',
}));

jest.mock('../components/spinner/spinner.constants', () => ({
  DISPLAY_NAME: { ICON: 'HeroUINative.Spinner.Icon' },
}));

type HostNode = NonNullable<ReturnType<typeof screen.toJSON>>;

/** Collects every host element that `SpinnerIcon` renders. */
const flatten = (node: HostNode): HostNode[] => [
  node,
  ...(node.children ?? [])
    .filter((child): child is HostNode => typeof child !== 'string')
    .flatMap(flatten),
];

const getIds = async (reactId: string) => {
  mockUseId.mockReturnValue(reactId);
  const { unmount } = await render(<SpinnerIcon />);
  const elements = flatten(screen.toJSON() as HostNode);
  await unmount();

  return {
    gradientIds: elements
      .map((element) => element.props.id)
      .filter((id): id is string => typeof id === 'string'),
    fillRefs: elements
      .map((element) => element.props.fill)
      .filter(
        (fill): fill is string =>
          typeof fill === 'string' && fill.startsWith('url(')
      ),
  };
};

describe('SpinnerIcon gradient ids', () => {
  it('references its own gradients', async () => {
    const { gradientIds, fillRefs } = await getIds('_r_1_');

    expect(gradientIds).toHaveLength(2);
    expect(fillRefs).toEqual(gradientIds.map((id) => `url(#${id})`));
  });

  it('gives every instance different ids', async () => {
    const first = (await getIds('_r_1_')).gradientIds;
    const second = (await getIds('_r_2_')).gradientIds;

    expect(first.filter((id) => second.includes(id))).toEqual([]);
  });

  it.each([':r1:', '«r1»', '_r_1_'])(
    'keeps only url-safe characters from the React id %s',
    async (reactId) => {
      const { gradientIds } = await getIds(reactId);

      expect(gradientIds).toHaveLength(2);
      gradientIds.forEach((id) => expect(id).toMatch(/^[a-zA-Z0-9_-]+$/));
    }
  );
});
