import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react'
import { useAuth } from '../features/auth/useAuth'
import {
  fetchUserProfile,
  updateUserProfile,
  ProfileCard,
  EditProfileForm,
  AccountSettingsCard,
  SignOutConfirmModal,
  ProfileSkeleton,
  type UserProfile,
  type UpdateProfileInput,
} from '../features/profile'

export const ProfilePage = () => {
  const { user, signOut, refreshUser } = useAuth()

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [isSignOutModalOpen, setIsSignOutModalOpen] = useState(false)

  // Toast notification state
  const [notification, setNotification] = useState<{
    message: string
    type: 'success' | 'error'
  } | null>(null)

  const showNotification = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type })
    setTimeout(() => {
      setNotification((curr) => (curr?.message === message ? null : curr))
    }, 4000)
  }, [])

  // Initial load
  useEffect(() => {
    let ignore = false

    async function fetchInitialProfile() {
      if (!user) {
        setLoading(false)
        return
      }

      const fallbackAuthData = {
        email: user.email ?? '',
        name: (user.user_metadata?.name as string | undefined) || '',
        created_at: user.created_at,
      }

      const { data, error: fetchErr } = await fetchUserProfile(user.id, fallbackAuthData)
      if (ignore) return

      if (fetchErr) {
        setError(fetchErr)
      } else {
        setProfile(data)
      }
      setLoading(false)
    }

    fetchInitialProfile()

    return () => {
      ignore = true
    }
  }, [user])

  // Explicit retry handler for error banner
  const handleRetry = async () => {
    if (!user) return
    setLoading(true)
    setError(null)

    const fallbackAuthData = {
      email: user.email ?? '',
      name: (user.user_metadata?.name as string | undefined) || '',
      created_at: user.created_at,
    }

    const { data, error: fetchErr } = await fetchUserProfile(user.id, fallbackAuthData)
    if (fetchErr) {
      setError(fetchErr)
    } else {
      setProfile(data)
    }
    setLoading(false)
  }

  // Handle saving profile changes
  const handleSaveProfile = async (
    input: UpdateProfileInput
  ): Promise<{ success: boolean; error?: string }> => {
    if (!user) return { success: false, error: 'User session not found.' }

    setIsSaving(true)
    const { data, error: updateErr } = await updateUserProfile(
      user.id,
      input,
      user.email ?? ''
    )
    setIsSaving(false)

    if (updateErr || !data) {
      const errorMsg = updateErr || 'Failed to update profile.'
      showNotification(errorMsg, 'error')
      return { success: false, error: errorMsg }
    }

    setProfile(data)
    setIsEditing(false)

    // Synchronize auth context state across the application
    await refreshUser()

    showNotification('Profile updated successfully!', 'success')
    return { success: true }
  }

  // Handle confirmed sign-out
  const handleConfirmSignOut = async () => {
    try {
      setIsSigningOut(true)
      await signOut()
    } catch {
      setIsSigningOut(false)
      setIsSignOutModalOpen(false)
      showNotification('Failed to sign out. Please try again.', 'error')
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm shadow-2xl backdrop-blur-md animate-in slide-in-from-bottom-3 duration-200 ${
            notification.type === 'error'
              ? 'border-red-500/30 bg-red-950/90 text-red-200'
              : 'border-emerald-500/30 bg-zinc-900/95 text-zinc-100'
          }`}
        >
          {notification.type === 'error' ? (
            <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Breadcrumb Header */}
      <div className="flex items-center gap-3 text-sm">
        <Link
          to="/home"
          className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-zinc-200 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Home
        </Link>
        <span className="text-zinc-600">/</span>
        <span className="text-zinc-200 font-medium">Profile &amp; Settings</span>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <ProfileSkeleton />
      ) : error ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-950/20 p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10 text-red-400 border border-red-500/20">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-100">Unable to load profile</h2>
            <p className="mt-1 text-xs text-zinc-400">{error}</p>
          </div>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-zinc-800 text-zinc-200 hover:bg-zinc-700 transition cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      ) : profile ? (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Profile Card / Edit Mode Form */}
          {isEditing ? (
            <EditProfileForm
              profile={profile}
              onSave={handleSaveProfile}
              onCancel={() => setIsEditing(false)}
              isSaving={isSaving}
            />
          ) : (
            <ProfileCard
              profile={profile}
              onEdit={() => setIsEditing(true)}
            />
          )}

          {/* Account Settings */}
          <AccountSettingsCard
            profile={profile}
            onSignOutClick={() => setIsSignOutModalOpen(true)}
          />
        </div>
      ) : null}

      {/* Sign Out Confirmation Modal */}
      <SignOutConfirmModal
        isOpen={isSignOutModalOpen}
        onClose={() => setIsSignOutModalOpen(false)}
        onConfirm={handleConfirmSignOut}
        isSigningOut={isSigningOut}
      />
    </div>
  )
}
