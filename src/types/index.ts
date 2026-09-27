/**
 * Global shared type definitions for ProgressFit.
 * Feature-specific domain models will reside in their respective feature folders.
 */

export interface NavItem {
  label: string
  path: string
  description?: string
}

export type RoutePath =
  | '/home'
  | '/workouts'
  | '/history'
  | '/progress'
  | '/profile'
  | '/login'
  | '/signup'
  | '/exercises'
