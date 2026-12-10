import { resolveLinkButtonAnimation } from '../components/link-button/link-button.utils';

describe('resolveLinkButtonAnimation', () => {
  it('turns the highlight off and keeps the rest of the config', () => {
    const scale = { value: 0.9 };
    expect(resolveLinkButtonAnimation({ scale })).toEqual({
      scale,
      highlight: false,
    });
  });

  it('turns the highlight off without a config', () => {
    expect(resolveLinkButtonAnimation(undefined)).toEqual({ highlight: false });
  });

  it.each([false, 'disabled', 'disable-all'] as const)(
    'passes %p through, so motion stays off',
    (value) => {
      expect(resolveLinkButtonAnimation(value)).toBe(value);
    }
  );
});
