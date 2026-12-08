/**
 * The text of a toast part that is read out when the toast is announced.
 */
import { createElement } from 'react';
import { getAnnouncementText } from '../toast.utils';

describe('getAnnouncementText', () => {
  it('returns a string as it is', () => {
    expect(getAnnouncementText('Changes saved')).toBe('Changes saved');
  });

  it('turns a number into text', () => {
    expect(getAnnouncementText(3)).toBe('3');
  });

  it('joins a list of strings and numbers', () => {
    expect(getAnnouncementText([3, ' files uploaded'])).toBe(
      '3 files uploaded'
    );
  });

  it('skips empty entries of a list', () => {
    expect(getAnnouncementText(['Saved', null, false, undefined])).toBe(
      'Saved'
    );
  });

  it('returns undefined for an element', () => {
    expect(getAnnouncementText(createElement('Text'))).toBeUndefined();
  });

  it('returns undefined for a list that contains an element', () => {
    expect(
      getAnnouncementText(['Saved ', createElement('Text')])
    ).toBeUndefined();
  });

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['an empty list', []],
  ])('returns undefined for %s', (_name, children) => {
    expect(getAnnouncementText(children)).toBeUndefined();
  });
});
