import { Alert } from '@mui/material';

/** Renders the banner produced by `useNotice`, or nothing when there is no message. */
export default function NoticeBar({ notice, onClose }) {
  if (!notice) return null;

  return (
    <Alert severity={notice.type} onClose={onClose}>
      {notice.text}
    </Alert>
  );
}
