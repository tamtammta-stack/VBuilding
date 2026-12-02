import { useEffect, useState } from 'react';
import { caseAttachmentsApi } from '../../api';

/**
 * An object URL for one image attachment, or null while it loads, when it fails, or when the
 * attachment is not an image. Failing quietly is deliberate: the download button next to the
 * preview still works, so a picture that cannot be shown is not worth a banner.
 */
export function useAttachmentPreview(caseId, attachment) {
  const [url, setUrl] = useState(null);
  const isImage = attachment.contentType?.startsWith('image/');

  useEffect(() => {
    if (!isImage || !caseId) return undefined;

    let objectUrl = null;
    let active = true;

    caseAttachmentsApi
      .content(caseId, attachment.id)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => setUrl(null));

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setUrl(null);
    };
  }, [attachment.id, caseId, isImage]);

  return url;
}
