import { useState } from 'react'
import { Shield, Fingerprint, Copy, Check, LogOut, KeyRound } from 'lucide-react'
import type { UserProfile } from '../types'

interface AccountSettingsCardProps {
  profile: UserProfile
  onSignOutClick: () => void
}

export const AccountSettingsCard = ({
  profile,
  onSignOutClick,
}: AccountSettingsCardProps) => {
  const [copied, setCopied] = useState(false)

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(profile.id)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback if clipboard API fails
      setCopied(false)
    }
  }

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 sm:p-8 backdrop-blur-sm shadow-xl space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-zinc-800/80">
        <h3 className="text-lg font-bold tracking-tight text-zinc-100 flex items-center gap-2">
          <Shield className="h-5 w-5 text-emerald-400" />
          Account &amp; Security Settings
        </h3>
        <p className="text-xs text-zinc-400 mt-1">
          Review your authenticated account identifiers and session management.
        </p>
      </div>

      {/* Account Info Details */}
      <div className="space-y-4">
        {/* User UUID */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-zinc-800/80 bg-zinc-950/40">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <Fingerprint className="h-3.5 w-3.5 text-emerald-400" />
              Account Identifier (UID)
            </div>
            <p className="text-xs font-mono text-zinc-300 break-all select-all">
              {profile.id}
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopyId}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-medium text-zinc-300 hover:text-white hover:border-zinc-700 transition shrink-0 cursor-pointer self-start sm:self-center"
            title="Copy Account ID to clipboard"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-zinc-400" />
                <span>Copy UID</span>
              </>
            )}
          </button>
        </div>

        {/* Auth Method */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 rounded-xl border border-zinc-800/80 bg-zinc-950/40">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <KeyRound className="h-3.5 w-3.5 text-emerald-400" />
              Authentication Method
            </div>
            <p className="text-sm text-zinc-300">
              Supabase Password-based Authentication
            </p>
          </div>
          <span className="inline-flex items-center self-start sm:self-center px-2.5 py-1 rounded-md text-xs font-medium bg-zinc-800 text-zinc-300 border border-zinc-700">
            Secure Session
          </span>
        </div>
      </div>

      {/* Danger Zone: Sign Out */}
      <div className="pt-4 border-t border-zinc-800/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-red-500/20 bg-red-950/10">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-zinc-200">
              Sign out of ProgressFit
            </p>
            <p className="text-xs text-zinc-400">
              Safely end your current session on this device.
            </p>
          </div>

          <button
            type="button"
            onClick={onSignOutClick}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-red-300 hover:text-white bg-red-500/10 hover:bg-red-600/80 border border-red-500/30 hover:border-red-600 rounded-xl transition shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500/40 cursor-pointer shrink-0"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  )
}
