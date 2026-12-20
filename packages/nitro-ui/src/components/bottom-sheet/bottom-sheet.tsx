import {
  Children,
  createContext,
  useCallback,
  useContext,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { View } from 'nitro-ui-renderer';
import { Platform } from 'nitro-ui-core';
import { NativeBottomSheet, type NativeBottomSheetMethods } from 'heroui-nitro-sheet';
import { useCSSVariable } from 'uniwind';
import { HeroText } from '../../helpers/internal/components';
import { CloseButton } from '../close-button';
import { DEFAULT_DETENTS, DISPLAY_NAME } from './bottom-sheet.constants';
import { bottomSheetClassNames } from './bottom-sheet.styles';
import type {
  BottomSheetBodyProps,
  BottomSheetCloseProps,
  BottomSheetContentProps,
  BottomSheetContextValue,
  BottomSheetDescriptionProps,
  BottomSheetFooterProps,
  BottomSheetHeaderProps,
  BottomSheetProps,
  BottomSheetTitleProps,
} from './bottom-sheet.types';
import { getStickyPart, isStickyPart } from './bottom-sheet.utils';
import { createSheetAnimationStore } from './bottom-sheet.animation';

const BottomSheetContext = createContext<BottomSheetContextValue | undefined>(undefined);

function useBottomSheetContext() {
  const context = useContext(BottomSheetContext);
  if (!context) {
    throw new Error(
      'BottomSheet.Content, Header, Body, Footer, Close, Title, and Description cannot be rendered outside BottomSheet'
    );
  }
  return context;
}

// --------------------------------------------------

/**
 * heroui-native's BottomSheet on `heroui-nitro-sheet`: every sheet
 * prop passes through, and a sticky `Header`/`Footer` inside `Content` moves to the
 * sheet's own header/footer slot.
 */
function BottomSheetRoot({
  ref,
  children,
  name: nameProp,
  detents = DEFAULT_DETENTS,
  backgroundColor,
  grabber = true,
  header,
  footer,
  ...rest
}: BottomSheetProps) {
  const id = useId();
  const name = nameProp ?? id;
  const overlay = useCSSVariable('--color-overlay');
  const resolvedBackgroundColor = backgroundColor ?? (typeof overlay === 'string' ? overlay : undefined);

  const stickyHeader = getStickyPart(children, DISPLAY_NAME.HEADER);
  const stickyFooter = getStickyPart(children, DISPLAY_NAME.FOOTER);
  // Android draws the grabber over the content, lower than iOS: the content leaves room for it.
  const hasGrabberInset = Platform.OS === 'android' && grabber;

  const sheet = useRef<NativeBottomSheet>(null);
  useImperativeHandle(ref, () => sheet.current as NativeBottomSheetMethods, []);
  const dismiss = useCallback(() => {
    sheet.current?.dismiss();
  }, []);

  // Per-frame position events only while `useBottomSheetAnimation` listens.
  const [isAnimationActive, setAnimationActive] = useState(false);
  const [animation] = useState(() => createSheetAnimationStore(setAnimationActive));

  const hasStickyHeader = stickyHeader != null;
  const hasStickyFooter = stickyFooter != null;
  const context = useMemo(
    () => ({ dismiss, animation, hasGrabberInset, hasStickyHeader, hasStickyFooter }),
    [dismiss, animation, hasGrabberInset, hasStickyHeader, hasStickyFooter]
  );

  return (
    <BottomSheetContext.Provider value={context}>
      <NativeBottomSheet
        ref={sheet}
        name={name}
        detents={detents}
        backgroundColor={resolvedBackgroundColor}
        grabber={grabber}
        header={(stickyHeader as ReactElement | undefined) ?? header}
        footer={(stickyFooter as ReactElement | undefined) ?? footer}
        onPositionChange={isAnimationActive ? (event) => animation.update(event.nativeEvent) : undefined}
        {...rest}
      >
        {/* The sheet's own slots render outside its content, so they keep this context too. */}
        {children}
      </NativeBottomSheet>
    </BottomSheetContext.Provider>
  );
}

// --------------------------------------------------

/**
 * The live values of the enclosing `BottomSheet`, heroui-native's `useBottomSheetAnimation`.
 * Must be called inside `BottomSheet`. Subscribe with `addListener` and set native view properties
 * in the listener; it runs every frame the sheet moves.
 */
export function useBottomSheetAnimation() {
  return useBottomSheetContext().animation;
}

// --------------------------------------------------

function BottomSheetContent({ children, className, ...rest }: BottomSheetContentProps) {
  const { hasGrabberInset, hasStickyHeader, hasStickyFooter } = useBottomSheetContext();
  const contentClassName = bottomSheetClassNames.content({
    topInset: hasStickyHeader ? 'none' : hasGrabberInset ? 'grabber' : 'default',
    bottomInset: hasStickyFooter ? 'none' : 'default',
    className,
  });
  return (
    <View className={contentClassName} {...rest}>
      {Children.toArray(children).filter((child) => !isStickyPart(child))}
    </View>
  );
}

// --------------------------------------------------

function BottomSheetHeader({ isSticky = false, className, ...rest }: BottomSheetHeaderProps) {
  const { hasGrabberInset } = useBottomSheetContext();
  const headerClassName = bottomSheetClassNames.header({
    isSticky,
    topInset: isSticky && hasGrabberInset ? 'grabber' : 'default',
    className,
  });
  return <View className={headerClassName} {...rest} />;
}

// --------------------------------------------------

function BottomSheetBody({ className, ...rest }: BottomSheetBodyProps) {
  return <View className={bottomSheetClassNames.body({ className })} {...rest} />;
}

// --------------------------------------------------

function BottomSheetFooter({ isSticky = false, className, ...rest }: BottomSheetFooterProps) {
  return <View className={bottomSheetClassNames.footer({ isSticky, className })} {...rest} />;
}

// --------------------------------------------------

function BottomSheetClose({ onPress, ...rest }: BottomSheetCloseProps) {
  const { dismiss } = useBottomSheetContext();
  return (
    <CloseButton
      onPress={() => {
        dismiss();
        onPress?.();
      }}
      {...rest}
    />
  );
}

// --------------------------------------------------

function BottomSheetTitle({ className, ...rest }: BottomSheetTitleProps) {
  return <HeroText className={bottomSheetClassNames.label({ className })} {...rest} />;
}

// --------------------------------------------------

function BottomSheetDescription({ className, ...rest }: BottomSheetDescriptionProps) {
  return <HeroText className={bottomSheetClassNames.description({ className })} {...rest} />;
}

// --------------------------------------------------

BottomSheetRoot.displayName = DISPLAY_NAME.ROOT;
BottomSheetContent.displayName = DISPLAY_NAME.CONTENT;
BottomSheetHeader.displayName = DISPLAY_NAME.HEADER;
BottomSheetBody.displayName = DISPLAY_NAME.BODY;
BottomSheetFooter.displayName = DISPLAY_NAME.FOOTER;
BottomSheetClose.displayName = DISPLAY_NAME.CLOSE;
BottomSheetTitle.displayName = DISPLAY_NAME.TITLE;
BottomSheetDescription.displayName = DISPLAY_NAME.DESCRIPTION;

/**
 * Compound BottomSheet component, heroui-native's API on a native sheet.
 *
 * @component BottomSheet - The sheet. Takes every sheet prop; present it through its ref.
 * @component BottomSheet.Content - Pads the sheet's content.
 * @component BottomSheet.Header - Top part; `isSticky` keeps it fixed above scrolling content.
 * @component BottomSheet.Body - Main part.
 * @component BottomSheet.Footer - Bottom part; `isSticky` keeps it fixed below scrolling content.
 * @component BottomSheet.Close - A CloseButton that dismisses the sheet.
 * @component BottomSheet.Title - The sheet's title.
 * @component BottomSheet.Description - The sheet's description.
 */
const BottomSheet = Object.assign(BottomSheetRoot, {
  Content: BottomSheetContent,
  Header: BottomSheetHeader,
  Body: BottomSheetBody,
  Footer: BottomSheetFooter,
  Close: BottomSheetClose,
  Title: BottomSheetTitle,
  Description: BottomSheetDescription,
});

export default BottomSheet;
