import VirtualizedLists from '@react-native/virtualized-lists';
import { act, render, screen } from '@testing-library/react-native';
import { createContext, useContext } from 'react';
import { ScrollView, Text } from 'react-native';
import { PortalProvider } from 'react-native-teleport';
import {
  DEFAULT_PORTAL_HOST,
  Portal,
  PortalHost,
  PortalScope,
  useIsInPortalScope,
} from '../primitives/portal/portal';

// react-native-teleport is replaced by the JS stand-in in jest.setup.js.

const ProbeContext = createContext('missing');

function Probe({ testID }: { testID: string }) {
  return <Text testID={testID}>{useContext(ProbeContext)}</Text>;
}

function ScopeProbe() {
  return (
    <Text testID="scope-probe">{useIsInPortalScope() ? 'in' : 'out'}</Text>
  );
}

// React Native's nested-list context, read the way VirtualizedList reads it.
const ListContext = (
  VirtualizedLists.VirtualizedList as unknown as {
    contextType: React.Context<unknown>;
  }
).contextType;

function ListContextProbe({ testID }: { testID: string }) {
  const list = useContext(ListContext);
  const scroll = useContext(ScrollView.Context);
  return (
    <Text
      testID={testID}
    >{`list:${list ? 'set' : 'null'} scroll:${scroll ? 'set' : 'null'}`}</Text>
  );
}

function InsideScreenList({ children }: { children: React.ReactNode }) {
  return (
    <ListContext.Provider value={{ horizontal: false }}>
      <ScrollView.Context.Provider value={{ horizontal: false }}>
        {children}
      </ScrollView.Context.Provider>
    </ListContext.Provider>
  );
}

function App({ children }: { children: React.ReactNode }) {
  return (
    <PortalProvider>
      {children}
      <PortalHost />
    </PortalProvider>
  );
}

describe('Portal (react-native-teleport)', () => {
  it('targets the default host when no hostName or scope is given', async () => {
    await render(
      <App>
        <Portal name="a">
          <Text>content</Text>
        </Portal>
      </App>
    );

    expect(
      screen.getByTestId(`teleport-portal:${DEFAULT_PORTAL_HOST}:a`)
    ).toBeTruthy();
    expect(screen.getByText('content')).toBeTruthy();
  });

  it('keeps context from the call site inside the portal content', async () => {
    await render(
      <App>
        <ProbeContext.Provider value="provided">
          <Portal name="ctx">
            <Probe testID="probe" />
          </Portal>
        </ProbeContext.Provider>
      </App>
    );

    expect(screen.getByTestId('probe')).toHaveTextContent('provided');
  });

  it('targets the nearest PortalScope host, and an explicit hostName wins', async () => {
    await render(
      <App>
        <PortalHost name="custom" />
        <PortalScope>
          <ScopeProbe />
          <Portal name="scoped">
            <Text>scoped</Text>
          </Portal>
          <Portal name="explicit" hostName="custom">
            <Text>explicit</Text>
          </Portal>
        </PortalScope>
      </App>
    );

    expect(screen.getByTestId('scope-probe')).toHaveTextContent('in');
    expect(
      screen.getByTestId(/^teleport-portal:heroui-native-scope-.+:scoped$/)
    ).toBeTruthy();
    expect(screen.getByTestId('teleport-portal:custom:explicit')).toBeTruthy();
  });

  it('reports being outside a scope by default', async () => {
    await render(
      <App>
        <ScopeProbe />
      </App>
    );

    expect(screen.getByTestId('scope-probe')).toHaveTextContent('out');
  });

  it('renders nothing and warns once when the host is not mounted', async () => {
    jest.useFakeTimers();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await render(
      <App>
        <Portal name="m1" hostName="nowhere">
          <Text>hidden</Text>
        </Portal>
        <Portal name="m2" hostName="nowhere">
          <Text>hidden too</Text>
        </Portal>
      </App>
    );

    await act(() => {
      jest.runAllTimers();
    });

    expect(screen.queryByText('hidden')).toBeNull();
    expect(screen.queryByText('hidden too')).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('name="nowhere"');
    warn.mockRestore();
    jest.useRealTimers();
  });

  it('renders in place without a host when inPlace is set', async () => {
    jest.useFakeTimers();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await render(
      <App>
        <ProbeContext.Provider value="provided">
          <Portal name="window" hostName="nowhere" inPlace>
            <Probe testID="in-place-probe" />
          </Portal>
        </ProbeContext.Provider>
      </App>
    );
    await act(() => {
      jest.runAllTimers();
    });

    expect(screen.getByTestId('in-place-probe')).toHaveTextContent('provided');
    expect(screen.queryByTestId(/^teleport-portal:/)).toBeNull();
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
    jest.useRealTimers();
  });

  it.each([
    ['teleported', false],
    ['in place', true],
  ])(
    'clears the list and scroll-view context of the call site (%s)',
    async (_label, inPlace) => {
      await render(
        <App>
          <InsideScreenList>
            <ListContextProbe testID="call-site" />
            <Portal name="lists" inPlace={inPlace}>
              <ListContextProbe testID="overlay" />
            </Portal>
          </InsideScreenList>
        </App>
      );

      expect(screen.getByTestId('call-site')).toHaveTextContent(
        'list:set scroll:set'
      );
      expect(screen.getByTestId('overlay')).toHaveTextContent(
        'list:null scroll:null'
      );
    }
  );

  it('does not warn when the host mounts in the same commit', async () => {
    jest.useFakeTimers();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await render(
      <App>
        <Portal name="early">
          <Text>early</Text>
        </Portal>
      </App>
    );
    await act(() => {
      jest.runAllTimers();
    });

    expect(screen.getByText('early')).toBeTruthy();
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
    jest.useRealTimers();
  });
});
