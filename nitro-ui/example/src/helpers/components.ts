/**
 * Component screens in this example, a subset of example/src/helpers/data/components.ts
 * in the React Native example. Add an entry here as each component is ported.
 */
export const COMPONENTS = [
  { title: 'Button', route: 'Button' },
  { title: 'Typography', route: 'Typography' },
] as const

export type ComponentRoute = (typeof COMPONENTS)[number]['route']
