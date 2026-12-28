'use client';

import { profileApi } from '@/lib/services/profile-api';
import { useAuth } from '@/lib/context/AuthContext';
import { ImageCropUploader } from '@/components/shared/ImageCropUploader';

/**
 * Profile-photo crop modal. Thin wrapper over ImageCropUploader (circle) that
 * posts to the profile picture API and updates AuthContext. Used by onboarding
 * (required) and Settings → Profile.
 */

export interface ProfileImageUploaderProps {
  open: boolean;
  onClose?: () => void;
  /** Called with the new Cloudinary URL after a successful upload. */
  onUploaded?: (url: string) => void;
  currentUrl?: string | null;
  /** Required mode (onboarding gate): no close/skip, must upload to proceed. */
  required?: boolean;
  title?: string;
  /** Why the photo is wanted, before the rules about the file. */
  reason?: string;
  /** Required mode: the way out, beside the save button. */
  wayOut?: React.ReactNode;
}

export function ProfileImageUploader({
  open,
  onClose,
  onUploaded,
  required = false,
  title,
  reason,
  wayOut,
}: ProfileImageUploaderProps) {
  const { updateUser } = useAuth();

  return (
    <ImageCropUploader
      open={open}
      onClose={onClose}
      required={required}
      shape="circle"
      title={title || 'Add your profile photo'}
      description={`${reason ? `${reason} ` : ''}PNG or JPG, up to 5 MB. Drag to reposition, slide to zoom.`}
      wayOut={wayOut}
      successMessage="Profile photo updated"
      saveLabel="Save photo"
      requiredSaveLabel="Save & continue"
      upload={async (blob) => {
        const url = await profileApi.uploadPicture(blob, 'avatar.jpg');
        if (!url) throw new Error('Could not upload your photo');
        updateUser({ profilePictureUrl: url });
        return url;
      }}
      onUploaded={onUploaded}
    />
  );
}
