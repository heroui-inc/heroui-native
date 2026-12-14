export * from './cn';
export { default as colorKit } from './color-kit';

// State as data attributes: the look of each state is a `data-*` class
export { toDataAttributes } from '../../internal/utils/data-attributes';
export type {
  DataAttributes,
  DataState,
} from '../../internal/utils/data-attributes';

// Motion: the helpers the library's own parts are built with
export {
  BASE_MOTION,
  EASE_IN_OUT_QUAD,
  LAYOUT_PROPERTIES,
  VISUAL_PROPERTIES,
  animateTo,
  createMotionComponent,
  isMotion,
  layerMotion,
  mergeMotion,
  pickMotion,
  resolvePressableStyle,
  scaleFadeLayoutAnimation,
  springToCurve,
  toSpringPhysics,
  toWorkletEasing,
  toWorkletMotion,
  withLayoutMotion,
} from '../../internal/motion';
export type {
  LayoutAnimationBuilder,
  Motion,
  MotionAnimation,
  MotionCurve,
  MotionDefaults,
  MotionDisableAllAnimation,
  MotionLayer,
  MotionLayoutProperty,
  MotionLoopAnimation,
  MotionLoopDefault,
  MotionPresence,
  MotionPresenceAnimation,
  MotionPresenceDefault,
  MotionPresenceDefaults,
  MotionPresenceResolved,
  MotionPressableStyle,
  MotionProperties,
  MotionProperty,
  MotionResolved,
  MotionRootAnimation,
  MotionShared,
  MotionSpring,
  MotionStatePresenceAnimation,
  MotionStyle,
  MotionVisualProperty,
  MotionWorkletAnimation,
  ScaleFadeState,
  SpringCurve,
  SpringShape,
  WithDisableAll,
  WorkletMotion,
} from '../../internal/motion';
