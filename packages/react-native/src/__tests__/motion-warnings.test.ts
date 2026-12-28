import { warnAboutIneffectiveClasses } from '../helpers/internal/motion/motion.warnings';

describe('warnAboutIneffectiveClasses', () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

  afterEach(() => warn.mockClear());
  afterAll(() => warn.mockRestore());

  it('warns about timing classes, with or without variants', () => {
    warnAboutIneffectiveClasses(
      'bg-accent duration-300 data-[pressed=true]:ease-out'
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain(
      'duration-300, data-[pressed=true]:ease-out'
    );
  });

  it('warns about Uniwind state variants and names the data attribute', () => {
    warnAboutIneffectiveClasses('active:scale-90 disabled:opacity-50');
    const messages = warn.mock.calls.map((call) => String(call[0]));
    expect(messages).toHaveLength(2);
    expect(messages[0]).toContain('data-[pressed=true]:');
    expect(messages[1]).toContain('data-[disabled=true]:');
  });

  it('stays quiet for data attributes and similar names', () => {
    warnAboutIneffectiveClasses(
      'data-[disabled=true]:opacity-50 data-[pressed=true]:scale-90 group-active:bg-accent easel'
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it('checks each className once', () => {
    warnAboutIneffectiveClasses('transition-none');
    warnAboutIneffectiveClasses('transition-none');
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
