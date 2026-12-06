import { Button, Dialog, Input } from 'heroui-native';
import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { View } from 'react-native';
import { LabScreen, LabValue } from '../../../components/portal-lab/lab-screen';

/**
 * Portal context persistence: a Dialog with a text input whose value lives in
 * a context provider above the Dialog.
 *
 * The input reads and writes the draft only through `useContext` (no props),
 * so this screen works only when portal content keeps the React context of
 * the place it is written. Checks:
 *
 * 1. Typing in the dialog updates the provider: the dialog mirror and the
 *    screen value (outside the portal) show the same text.
 * 2. The draft persists across states: close the dialog, the screen keeps the
 *    text; reopen it, the input shows it again and editing continues.
 * 3. Updates from outside the dialog reach it: "Clear draft" on the screen
 *    empties the input the next time the dialog opens.
 *
 * Without context continuity the dialog falls back to the default value
 * below: the input shows "(no provider)" and typing changes nothing.
 */

type DraftContextValue = {
  draft: string;
  setDraft: (next: string) => void;
  edits: number;
};

const NO_PROVIDER = '(no provider)';

const DraftContext = createContext<DraftContextValue>({
  draft: NO_PROVIDER,
  setDraft: () => {},
  edits: 0,
});

function DraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraftState] = useState('');
  const [edits, setEdits] = useState(0);

  const value = useMemo(
    () => ({
      draft,
      edits,
      setDraft: (next: string) => {
        setDraftState(next);
        setEdits((count) => count + 1);
      },
    }),
    [draft, edits]
  );

  return (
    <DraftContext.Provider value={value}>{children}</DraftContext.Provider>
  );
}

/** Input inside the dialog: talks to the provider through context only. */
function DraftInput() {
  const { draft, setDraft } = useContext(DraftContext);

  return (
    <Input
      testID="context-dialog-input"
      value={draft}
      onChangeText={setDraft}
      placeholder="Write a draft"
      autoCapitalize="none"
      autoCorrect={false}
      spellCheck={false}
    />
  );
}

/** Read-only view of the provider, rendered inside or outside the portal. */
function DraftMirror({ testID, label }: { testID: string; label: string }) {
  const { draft } = useContext(DraftContext);
  return <LabValue testID={testID} label={label} value={draft || 'empty'} />;
}

function EditCount() {
  const { edits } = useContext(DraftContext);
  return (
    <LabValue
      testID="context-dialog-edits"
      label="Edits"
      value={String(edits)}
    />
  );
}

function DraftScreen() {
  const { setDraft } = useContext(DraftContext);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <View className="gap-3">
      <DraftMirror testID="context-dialog-screen-value" label="Screen" />
      <EditCount />

      <Dialog isOpen={isOpen} onOpenChange={setIsOpen}>
        <Dialog.Trigger asChild>
          <Button testID="context-dialog-trigger" variant="secondary">
            Edit draft
          </Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content testID="context-dialog-content">
            <Dialog.Title>Edit draft</Dialog.Title>
            <View className="my-4 gap-3">
              <DraftInput />
              <DraftMirror
                testID="context-dialog-dialog-value"
                label="Dialog"
              />
            </View>
            <Button
              testID="context-dialog-done"
              size="sm"
              onPress={() => setIsOpen(false)}
            >
              Done
            </Button>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>

      <Button
        testID="context-dialog-clear"
        variant="ghost"
        onPress={() => setDraft('')}
      >
        Clear draft
      </Button>
    </View>
  );
}

export default function ContextDialogFixture() {
  return (
    <LabScreen
      id="context-dialog"
      title="Dialog context persistence"
      description="The dialog input reads and writes a draft held in a provider above the dialog."
    >
      <DraftProvider>
        <DraftScreen />
      </DraftProvider>
    </LabScreen>
  );
}
