/**
 * Each `SpinnerIcon` must reference its own gradients: on web, SVG ids are
 * global to the document
 * (https://github.com/heroui-inc/heroui-native/issues/540).
 */
import { Children, isValidElement, type ReactElement } from 'react';
import { SpinnerIcon } from '../components/spinner/spinner-icon';

const mockUseId = jest.fn<string, []>();

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useId: () => mockUseId(),
}));

// Only the returned element tree is inspected, so host names are enough.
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

type AnyElement = ReactElement<Record<string, unknown>>;

/** Collects every element of the tree that `SpinnerIcon` returns. */
const flatten = (element: AnyElement): AnyElement[] => [
  element,
  ...Children.toArray(element.props.children as never)
    .filter(isValidElement)
    .flatMap((child) => flatten(child as AnyElement)),
];

const getIds = (reactId: string) => {
  mockUseId.mockReturnValueOnce(reactId);
  const elements = flatten(SpinnerIcon({}) as AnyElement);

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
  it('references its own gradients', () => {
    const { gradientIds, fillRefs } = getIds('_r_1_');

    expect(gradientIds).toHaveLength(2);
    expect(fillRefs).toEqual(gradientIds.map((id) => `url(#${id})`));
  });

  it('gives every instance different ids', () => {
    const first = getIds('_r_1_').gradientIds;
    const second = getIds('_r_2_').gradientIds;

    expect(first.filter((id) => second.includes(id))).toEqual([]);
  });

  it.each([':r1:', '«r1»', '_r_1_'])(
    'keeps only url-safe characters from the React id %s',
    (reactId) => {
      getIds(reactId).gradientIds.forEach((id) =>
        expect(id).toMatch(/^[a-zA-Z0-9_-]+$/)
      );
    }
  );
});
