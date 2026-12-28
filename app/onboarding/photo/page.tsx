'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/context/AuthContext';
import { ProfileImageUploader } from '@/components/shared/ProfileImageUploader';
import { toast } from 'sonner';
import { workspacePath } from '@/lib/services/workspace-scope';

/**
 * Mandatory profile-photo step. The OnboardingGuard sends any mentor/mentee
 * without a photo here (including existing users on their next login). The
 * uploader runs in `required` mode — no skipping — and on success we head to the
 * dashboard. Admins and anyone who already has a photo are bounced straight out.
 */
export default function OnboardingPhotoPage() {
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (!user) { router.replace(workspacePath('/login')); return; }
    const exempt = user.role !== 'mentor' && user.role !== 'mentee';
    if (exempt || user.profilePictureUrl) router.replace(workspacePath(`/${user.role}/dashboard`));
  }, [user, isLoading, router]);

  return (
    <div className="min-h-screen bg-canvas">
      <h1 className="sr-only">Add your photo</h1>
      {/* The dialog covers the page, so everything there is to say is in it. */}
      <ProfileImageUploader
        open
        required
        title="Last step: add your photo"
        reason={`It helps your ${user?.role === 'mentor' ? 'mentees' : 'mentor and clan'} recognise you.`}
        wayOut={(
          <button type="button" onClick={() => void logout()} className="rounded-lg px-2 py-2 text-sm text-slate-600 hover:text-slate-900">
            Sign out
          </button>
        )}
        onUploaded={() => {
          toast.success('Welcome to Pathment!');
          router.push(workspacePath(`/${user?.role}/dashboard`));
        }}
      />
    </div>
  );
}
