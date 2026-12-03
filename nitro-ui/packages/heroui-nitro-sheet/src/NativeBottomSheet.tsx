import {
  PureComponent,
  createElement,
  createRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react'
import {
  RendererContext,
  RootLayoutContext,
  View,
  ViewControllerContext,
  useRootContext,
  useSafeAreaInsets,
  viewPropsSetters,
  type ReactRoot,
  type ViewProps,
} from 'nitro-ui-renderer'
import type { View as HybridView, ViewController } from 'nitro-ui-renderer/hybrids'
import { Platform } from 'nitro-ui-core'
import { DETENT_AUTO, DETENT_PEEK, BottomSheetView, BottomSheetContentView } from './BottomSheetView.nitro'
import { BottomSheetViewHost } from './BottomSheetViewHost'
import type { DetentInfo } from './DetentInfo'
import type { SheetDetent, NativeBottomSheetMethods, NativeBottomSheetProps } from './NativeBottomSheet.types'

/** Android's `BottomSheetBehavior` rests at most at three heights. */
const MAX_DETENTS = 3

function toNativeDetents(detents: SheetDetent[]): number[] {
  if (detents.length > MAX_DETENTS) {
    console.warn(`NativeBottomSheet: only ${MAX_DETENTS} detents are supported; the rest are ignored.`)
  }
  return detents.slice(0, MAX_DETENTS).map((detent) => {
    if (detent === 'auto') return DETENT_AUTO
    if (detent === 'peek') return DETENT_PEEK
    if (detent <= 0 || detent > 1) throw new RangeError(`NativeBottomSheet: detent ${detent} must be above 0 and at most 1.`)
    return detent
  })
}

function renderSlot(slot: ComponentType<unknown> | ReactElement | undefined) {
  if (slot === undefined) return null
  return isValidElement(slot) ? slot : createElement(slot)
}

/** The size a view controller gives its content, followed as it changes. */
function useControllerSize(controller: ViewController) {
  const store = useMemo(() => {
    let snapshot = { width: 0, height: 0 }
    return {
      getSnapshot: () => {
        const { width, height } = controller.view.getFrame()
        if (width !== snapshot.width || height !== snapshot.height) snapshot = { width, height }
        return snapshot
      },
      subscribe: (onChange: () => void) => controller.addOnSizeChangedListener(onChange).remove,
    }
  }, [controller])
  return useSyncExternalStore(store.subscribe, store.getSnapshot)
}

const DEFAULT_DETENTS: SheetDetent[] = ['auto']

/**
 * The footer slot. The footer takes the bottom safe area: on Android the sheet
 * then leaves it out of `auto`, and with fixed detents (both platforms) the content runs to the
 * sheet's bottom edge, so the footer keeps its actions above the navigation bar / home indicator.
 */
function SheetFooter({
  footerRef,
  style,
  isAuto,
  background,
  bottomInset,
  children,
}: {
  footerRef: RefObject<HybridView | null>
  style: NativeBottomSheetProps['footerStyle']
  isAuto: boolean
  /** The sheet's background, so content scrolling under the footer doesn't show through it. */
  background: NativeBottomSheetProps['backgroundColor']
  /**
   * The window's bottom inset (navigation bar / home indicator), read from the page. The sheet's
   * own controller can't give it: NitroUI counts the part of a view below the window as unsafe,
   * so a sheet resting at a lower detent reports most of its height as its bottom inset.
   */
  bottomInset: number
  children: ReactNode
}) {
  // iOS adds the safe area below an `auto` sheet's content itself.
  const paddingBottom = Platform.OS === 'ios' && isAuto ? 0 : bottomInset
  return (
    <View ref={footerRef as never} style={{ background, ...style }} layout={{ paddingBottom }}>
      {children}
    </View>
  )
}

interface SheetViewProps extends NativeBottomSheetProps {
  handle: Ref<NativeBottomSheetMethods>
}

/**
 * The function component behind `NativeBottomSheet`: it owns the native sheet, the content controller its
 * children render into and the body that measures them.
 */
function SheetView(props: SheetViewProps) {
  const {
    handle,
    children,
    detents = DEFAULT_DETENTS,
    dimmed = true,
    dimColor,
    dimOpacity,
    dimBlur,
    scrollableRef,
    initialDetentIndex = -1,
    initialDetentAnimated = true,
    lazy = false,
    dimmedDetentIndex = 0,
    dismissible = true,
    draggable = true,
    backgroundColor,
    cornerRadius,
    grabber = true,
    maxContentHeight,
    header,
    headerStyle,
    footer,
    footerStyle,
    style,
    className,
    layout,
  } = props

  const [sheet] = useState(() => new BottomSheetView())
  const [content] = useState(() => new BottomSheetContentView())
  const pageController = useRootContext()
  const pageSize = useControllerSize(pageController)
  const pageInsets = useSafeAreaInsets()
  const size = useControllerSize(content.viewController)
  // Before the sheet is first shown its controller has no size yet: lay out at the page's width.
  const width = size.width || pageSize.width

  const nativeDetents = useMemo(() => toNativeDetents(detents), [detents])
  const isAuto = nativeDetents.includes(DETENT_AUTO)

  // The content is an independent React root, like a List cell: a portal into the sheet's own
  // view. The sheet sets the root's width (and its height for fixed detents); for `auto` the
  // height stays automatic, so the layout engine measures the content and writes that height
  // back to the native content view, which sizes the detent without a round trip to JS.
  const renderer = useContext(RendererContext)
  if (renderer === undefined) throw new Error('NativeBottomSheet must be rendered inside a NitroUI root.')
  const portalKey = useId()
  const root = useMemo<ReactRoot>(() => ({ rootView: content }), [content])
  const requestLayout = useCallback(() => renderer.requestPortalLayout(root), [renderer, root])
  const rootLayout = useRef<ViewProps['layout']>(undefined)
  useLayoutEffect(() => {
    const next = { width, height: isAuto ? undefined : size.height }
    // The renderer always defines the layout setter; the type marks every setter optional.
    viewPropsSetters.layout!(content, next, rootLayout.current)
    rootLayout.current = next
    requestLayout()
  }, [content, width, size.height, isAuto, requestLayout])

  // `lazy` renders the children on the first `present()`, which waits for that render.
  const [isRendered, setRendered] = useState(!lazy)
  const rendered = useRef(!lazy)
  const waiting = useRef<(() => void)[]>([])
  useLayoutEffect(() => {
    rendered.current = isRendered
    if (!isRendered) return
    const resolvers = waiting.current
    waiting.current = []
    resolvers.forEach((resolve) => resolve())
  }, [isRendered])

  // `scrollableRef` points into the content, which mounts after this component: the native sheet
  // reads it on every commit and right before presenting.
  const attachScrollable = useCallback(() => {
    const scrollable = (scrollableRef?.current ?? undefined) as HybridView | undefined
    if (sheet.scrollable !== scrollable) sheet.scrollable = scrollable
  }, [sheet, scrollableRef])
  useLayoutEffect(attachScrollable)

  const footerRef = useRef<HybridView>(null)
  useLayoutEffect(() => {
    const footerView = footerRef.current ?? undefined
    if (sheet.footer !== footerView) sheet.footer = footerView
  })

  useImperativeHandle(
    handle,
    () => {
      const whenRendered = () =>
        rendered.current
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              waiting.current.push(resolve)
              setRendered(true)
            })
      return {
        present: async (index = 0, animated = true) => {
          await whenRendered()
          attachScrollable()
          return sheet.present(index, animated)
        },
        resize: (index) => sheet.resize(index),
        dismiss: (animated = true) => sheet.dismiss(animated),
        dismissStack: (animated = true) => sheet.dismissStack(animated),
      }
    },
    [sheet]
  )

  // Native callbacks are set once and read the latest props, so re-renders cost nothing. The
  // per-frame ones (position, drag change) are only set while a prop listens to them.
  const latest = useRef(props)
  latest.current = props
  useLayoutEffect(() => {
    const event = (info: DetentInfo) => ({ nativeEvent: info })
    sheet.onWillPresent = (info) => latest.current.onWillPresent?.(event(info))
    sheet.onDidPresent = (info) => latest.current.onDidPresent?.(event(info))
    sheet.onWillDismiss = () => latest.current.onWillDismiss?.({ nativeEvent: null })
    sheet.onDidDismiss = () => latest.current.onDidDismiss?.({ nativeEvent: null })
    sheet.onDismissAttempt = () => latest.current.onDismissAttempt?.({ nativeEvent: null })
    sheet.onDetentChange = (info) => latest.current.onDetentChange?.(event(info))
    sheet.onDragBegin = (info) => latest.current.onDragBegin?.(event(info))
    sheet.onDragEnd = (info) => latest.current.onDragEnd?.(event(info))
    sheet.onBackPress = () => latest.current.onBackPress?.() === true
  }, [sheet])
  const listensToPosition = props.onPositionChange !== undefined
  const listensToDrag = props.onDragChange !== undefined
  useLayoutEffect(() => {
    sheet.onPositionChange = listensToPosition
      ? (info, realtime) => latest.current.onPositionChange?.({ nativeEvent: { ...info, realtime } })
      : undefined
    sheet.onDragChange = listensToDrag
      ? (info) => latest.current.onDragChange?.({ nativeEvent: info })
      : undefined
  }, [sheet, listensToPosition, listensToDrag])

  // `onMount`, then the initial presentation once the native views are attached.
  useEffect(() => {
    latest.current.onMount?.({ nativeEvent: null })
    if (initialDetentIndex < 0) return
    const frame = requestAnimationFrame(() => {
      setRendered(true)
      rendered.current = true
      sheet.present(initialDetentIndex, initialDetentAnimated).catch(console.error)
    })
    return () => cancelAnimationFrame(frame)
    // Only on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const headerElement = renderSlot(header)
  const footerElement = renderSlot(footer)

  const portal = renderer.createPortal(
    <RootLayoutContext.Provider value={requestLayout}>
      <ViewControllerContext.Provider value={content.viewController}>
        {isRendered && (
          <>
            {headerElement && <View style={headerStyle}>{headerElement}</View>}
            {/* Fixed detents: the content fills the sheet between header and footer. */}
            <View className={className} style={style} layout={isAuto ? layout : { flex: 1, ...layout }}>
              {children}
            </View>
            {footerElement && (
              <SheetFooter footerRef={footerRef} style={footerStyle} isAuto={isAuto} background={backgroundColor} bottomInset={pageInsets.bottom}>
                {footerElement}
              </SheetFooter>
            )}
          </>
        )}
      </ViewControllerContext.Provider>
    </RootLayoutContext.Provider>,
    root,
    portalKey
  )

  return (
    <>
      <BottomSheetViewHost
        sheet={sheet}
        content={content}
        detents={nativeDetents}
        maxContentHeight={maxContentHeight}
        grabber={grabber}
        cornerRadius={cornerRadius}
        backgroundColor={backgroundColor}
        dismissible={dismissible}
        draggable={draggable}
        dimmed={dimmed}
        dimmedDetentIndex={dimmedDetentIndex}
        dimColor={dimColor}
        dimOpacity={dimOpacity}
        dimBlur={dimBlur}
        layout={{ position: 'absolute', width: 0, height: 0 }}
      />
      {portal}
    </>
  )
}

/**
 * A native bottom sheet for NitroUI: `UISheetPresentationController` on iOS and Material's
 * `BottomSheetBehavior` on Android.
 *
 * ```tsx
 * const sheet = useRef<NativeBottomSheet>(null)
 * <NativeBottomSheet ref={sheet} detents={['auto', 1]}>…</NativeBottomSheet>
 * sheet.current?.present()
 * ```
 */
export class NativeBottomSheet extends PureComponent<NativeBottomSheetProps> implements NativeBottomSheetMethods {
  static displayName = 'NativeBottomSheet'

  /** Sheets with a `name`, for the static methods. */
  private static readonly instances = new Map<string, NativeBottomSheet>()
  /** Every mounted sheet, for `dismissAll()`. */
  private static readonly mountedInstances = new Set<NativeBottomSheet>()

  private readonly handle = createRef<NativeBottomSheetMethods>()

  componentDidMount() {
    NativeBottomSheet.mountedInstances.add(this)
    this.register(this.props.name)
  }

  componentDidUpdate(previous: NativeBottomSheetProps) {
    if (previous.name === this.props.name) return
    this.unregister(previous.name)
    this.register(this.props.name)
  }

  componentWillUnmount() {
    NativeBottomSheet.mountedInstances.delete(this)
    this.unregister(this.props.name)
  }

  present(index = 0, animated = true): Promise<void> {
    return this.methods.present(index, animated)
  }

  resize(index: number): Promise<void> {
    return this.methods.resize(index)
  }

  dismiss(animated = true): Promise<void> {
    return this.methods.dismiss(animated)
  }

  dismissStack(animated = true): Promise<void> {
    return this.methods.dismissStack(animated)
  }

  // Async: an unknown name rejects the promise instead of throwing at the call.
  static async present(name: string, index = 0, animated = true): Promise<void> {
    return NativeBottomSheet.instance(name).present(index, animated)
  }

  static async resize(name: string, index: number): Promise<void> {
    return NativeBottomSheet.instance(name).resize(index)
  }

  static async dismiss(name: string, animated = true): Promise<void> {
    return NativeBottomSheet.instance(name).dismiss(animated)
  }

  static async dismissStack(name: string, animated = true): Promise<void> {
    return NativeBottomSheet.instance(name).dismissStack(animated)
  }

  /** Dismisses every presented sheet; a sheet that is not presented resolves right away. */
  static async dismissAll(animated = true): Promise<void> {
    await Promise.all([...NativeBottomSheet.mountedInstances].map((sheet) => sheet.dismiss(animated)))
  }

  private get methods(): NativeBottomSheetMethods {
    const methods = this.handle.current
    if (!methods) throw new Error('NativeBottomSheet is not mounted.')
    return methods
  }

  private static instance(name: string): NativeBottomSheet {
    const sheet = NativeBottomSheet.instances.get(name)
    if (!sheet) throw new Error(`NativeBottomSheet: no sheet named "${name}" is mounted.`)
    return sheet
  }

  private register(name: string | undefined) {
    if (name === undefined) return
    if (NativeBottomSheet.instances.has(name)) console.warn(`NativeBottomSheet: another sheet is already named "${name}".`)
    NativeBottomSheet.instances.set(name, this)
  }

  private unregister(name: string | undefined) {
    if (name !== undefined && NativeBottomSheet.instances.get(name) === this) NativeBottomSheet.instances.delete(name)
  }

  render() {
    return <SheetView {...this.props} handle={this.handle} />
  }
}
