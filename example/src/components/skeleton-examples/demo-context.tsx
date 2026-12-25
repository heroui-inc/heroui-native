import { type SkeletonAnimation } from 'heroui-native';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type FC,
  type PropsWithChildren,
} from 'react';

/** How long a fake request takes */
const REQUEST_DURATION = 2200;

type SkeletonDemoValue = {
  /** Variant applied to the app examples */
  variant: SkeletonAnimation;
  setVariant: (variant: SkeletonAnimation) => void;
  /** Keeps every request pending, to look at the placeholders */
  isPaused: boolean;
  setIsPaused: (isPaused: boolean) => void;
  /** Goes up on every "reload all" */
  reloadCount: number;
  reloadAll: () => void;
};

const SkeletonDemoContext = createContext<SkeletonDemoValue | null>(null);

export const SkeletonDemoProvider: FC<PropsWithChildren> = ({ children }) => {
  const [variant, setVariant] = useState<SkeletonAnimation>('shimmer');
  const [isPaused, setIsPaused] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);

  const reloadAll = useCallback(() => setReloadCount((count) => count + 1), []);

  const value = useMemo(
    () => ({
      variant,
      setVariant,
      isPaused,
      setIsPaused,
      reloadCount,
      reloadAll,
    }),
    [variant, isPaused, reloadCount, reloadAll]
  );

  return (
    <SkeletonDemoContext.Provider value={value}>
      {children}
    </SkeletonDemoContext.Provider>
  );
};

export const useSkeletonDemo = (): SkeletonDemoValue => {
  const value = useContext(SkeletonDemoContext);

  if (!value) {
    throw new Error('useSkeletonDemo must be used in SkeletonDemoProvider');
  }

  return value;
};

/**
 * A request with the shape of a query hook: `data` is `undefined` until it
 * resolves, so the examples have to deal with missing data as real apps do.
 */
export const useFakeQuery = <T,>(result: T) => {
  const { isPaused, reloadCount } = useSkeletonDemo();
  const [isPending, setIsPending] = useState(true);
  const [requestCount, setRequestCount] = useState(0);

  useEffect(() => {
    setIsPending(true);
    const timeout = setTimeout(() => setIsPending(false), REQUEST_DURATION);
    return () => clearTimeout(timeout);
  }, [requestCount, reloadCount]);

  const refetch = useCallback(() => setRequestCount((count) => count + 1), []);

  const isLoading = isPending || isPaused;

  return {
    data: isLoading ? undefined : result,
    isLoading,
    refetch,
    /** Changes with every request, to reload images */
    requestKey: `${reloadCount}-${requestCount}`,
  };
};
