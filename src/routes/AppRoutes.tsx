import { Routes, Route, Navigate } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout'
import { ProtectedRoute } from '../features/auth/ProtectedRoute'
import { PublicRoute } from '../features/auth/PublicRoute'
import { HomePage } from '../pages/HomePage'
import { LoginPage } from '../pages/LoginPage'
import { SignUpPage } from '../pages/SignUpPage'
import { WorkoutsPage } from '../pages/WorkoutsPage'
import { TemplateBuilderPage } from '../pages/TemplateBuilderPage'
import { ExercisesPage } from '../pages/ExercisesPage'
import { HistoryPage } from '../pages/HistoryPage'
import { ProgressPage } from '../pages/ProgressPage'
import { ProfilePage } from '../pages/ProfilePage'
import { NotFoundPage } from '../pages/NotFoundPage'

import { ActiveWorkoutPage } from '../pages/ActiveWorkoutPage'
import { WorkoutSummaryPage } from '../pages/WorkoutSummaryPage'
import { WorkoutDetailPage } from '../pages/WorkoutDetailPage'

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Root redirect to default /home route */}
      <Route path="/" element={<Navigate to="/home" replace />} />

      {/* Public-only routes (redirect to /home if already authenticated) */}
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignUpPage />} />
      </Route>

      {/* Protected routes (require authentication) */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/home" element={<HomePage />} />
          <Route path="/workouts" element={<WorkoutsPage />} />
          <Route path="/workouts/templates/:id" element={<TemplateBuilderPage />} />
          <Route path="/workouts/active/:id" element={<ActiveWorkoutPage />} />
          <Route path="/workouts/summary/:id" element={<WorkoutSummaryPage />} />
          <Route path="/exercises" element={<ExercisesPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/history/:id" element={<WorkoutDetailPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  )
}
