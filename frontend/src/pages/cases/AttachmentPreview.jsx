import { Box, ButtonBase, Dialog } from '@mui/material';
import { useState } from 'react';
import { useAttachmentPreview } from './useAttachmentPreview';

const THUMBNAIL_SIZE = 56;

/**
 * A thumbnail of an image attachment that opens the full picture when clicked. Renders nothing
 * for videos, and for image formats the browser cannot decode (HEIC from an iPhone, typically):
 * those are still reachable through the download button beside it.
 */
export default function AttachmentPreview({ caseId, attachment }) {
  const url = useAttachmentPreview(caseId, attachment);
  const [open, setOpen] = useState(false);
  const [broken, setBroken] = useState(false);

  if (!url || broken) return null;

  return (
    <>
      <ButtonBase
        onClick={() => setOpen(true)}
        aria-label={attachment.fileName}
        sx={{ borderRadius: 1, overflow: 'hidden', flexShrink: 0 }}
      >
        <Box
          component="img"
          src={url}
          alt={attachment.fileName}
          onError={() => setBroken(true)}
          sx={{
            width: THUMBNAIL_SIZE,
            height: THUMBNAIL_SIZE,
            objectFit: 'cover',
            display: 'block',
          }}
        />
      </ButtonBase>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="lg">
        <Box
          component="img"
          src={url}
          alt={attachment.fileName}
          onClick={() => setOpen(false)}
          sx={{ maxWidth: '100%', maxHeight: '85vh', display: 'block' }}
        />
      </Dialog>
    </>
  );
}
