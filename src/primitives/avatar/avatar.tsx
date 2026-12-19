import * as React from 'react';
import { createContext, forwardRef, useEffect, useMemo, useState } from 'react';
import {
  type ImageErrorEvent,
  type ImageLoadEvent,
  Image as RNImage,
  View,
} from 'react-native';
import * as Slot from '../slot';
import type {
  AvatarStatus,
  FallbackProps,
  FallbackRef,
  ImageProps,
  ImageRef,
  RootProps,
  RootRef,
} from './avatar.types';
import { isSameSource, isValidSource } from './avatar.utils';

interface IRootContext extends RootProps {
  status: AvatarStatus;
  setStatus: (status: AvatarStatus) => void;
  /** Whether the avatar itself is mounted and not hidden by `<Activity>` */
  isActiveRef: React.RefObject<boolean>;
}

const RootContext = createContext<IRootContext | null>(null);

export function useRootContext() {
  const context = React.useContext(RootContext);
  if (!context) {
    throw new Error(
      'Avatar compound components cannot be rendered outside the Avatar component'
    );
  }
  return context;
}

// --------------------------------------------------

const Root = forwardRef<RootRef, RootProps>(
  ({ asChild, alt = 'Avatar', ...viewProps }, ref) => {
    const [status, setStatus] = useState<AvatarStatus>('error');
    const isActiveRef = React.useRef(false);

    // React cleans up the effects of a parent first, so this is already `false`
    // for an image that goes away together with the avatar
    useEffect(() => {
      isActiveRef.current = true;
      return () => {
        isActiveRef.current = false;
      };
    }, []);

    const Component = asChild ? Slot.View : View;

    const value = useMemo(
      () => ({
        alt,
        status,
        setStatus,
        isActiveRef,
      }),
      [alt, status, setStatus]
    );

    return (
      <RootContext.Provider value={value}>
        <Component ref={ref} {...viewProps} />
      </RootContext.Provider>
    );
  }
);

Root.displayName = 'HeroUINative.Primitive.Avatar.Root';

// --------------------------------------------------

// Annotated so generated declarations don't inline React Native's private
// image source types.
const Image: React.ForwardRefExoticComponent<
  ImageProps & React.RefAttributes<ImageRef>
> = forwardRef<ImageRef, ImageProps>(
  (
    {
      asChild,
      children,
      onLoad: onLoadProps,
      onError: onErrorProps,
      onLoadingStatusChange,
      ...props
    },
    ref
  ) => {
    const { alt, setStatus, status, isActiveRef } = useRootContext();

    // Use ref to track the previous source value for comparison
    const previousSourceRef = React.useRef<ImageProps['source'] | undefined>(
      undefined
    );

    useEffect(() => {
      const currentSource = props?.source;
      const previousSource = previousSourceRef.current;

      // Only reset status if the source actually changed (not just reference)
      const sourceChanged = !isSameSource(currentSource, previousSource);

      if (sourceChanged) {
        // Update the ref to track the new source
        previousSourceRef.current = currentSource;

        if (isValidSource(currentSource)) {
          setStatus('loading');
        } else {
          setStatus('error');
        }
      }
    }, [props?.source, setStatus]);

    // Show the fallback again when the image unmounts. Kept apart from the
    // source effect, whose cleanup also runs when only the source reference
    // changes. Clearing the ref lets a re-run effect load the source again.
    useEffect(() => {
      return () => {
        // The value at cleanup time is the one that matters
        // eslint-disable-next-line react-hooks/exhaustive-deps
        if (!isActiveRef.current) return;

        previousSourceRef.current = undefined;
        setStatus('error');
      };
    }, [setStatus, isActiveRef]);

    const onLoad = React.useCallback(
      (e: ImageLoadEvent) => {
        setStatus('loaded');
        onLoadingStatusChange?.('loaded');
        onLoadProps?.(e);
      },
      [onLoadProps, setStatus, onLoadingStatusChange]
    );

    const onError = React.useCallback(
      (e: ImageErrorEvent) => {
        setStatus('error');
        onLoadingStatusChange?.('error');
        onErrorProps?.(e);
      },
      [onErrorProps, setStatus, onLoadingStatusChange]
    );

    if (status === 'error') {
      return null;
    }

    if (asChild) {
      return (
        <Slot.Image
          ref={ref}
          alt={alt}
          onLoad={onLoad}
          onError={onError}
          {...props}
        >
          {children}
        </Slot.Image>
      );
    }

    return (
      <RNImage
        ref={ref}
        alt={alt}
        onLoad={onLoad}
        onError={onError}
        {...props}
      />
    );
  }
);

Image.displayName = 'HeroUINative.Primitive.Avatar.Image';

// --------------------------------------------------

const Fallback = forwardRef<FallbackRef, FallbackProps>(
  ({ asChild, ...props }, ref) => {
    const { alt, status } = useRootContext();

    if (status !== 'error') {
      return null;
    }

    const Component = asChild ? Slot.View : View;

    return <Component ref={ref} role={'img'} aria-label={alt} {...props} />;
  }
);

Fallback.displayName = 'HeroUINative.Primitive.Avatar.Fallback';

// --------------------------------------------------

export { Fallback, Image, Root };
