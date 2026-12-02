import DownloadIcon from '@mui/icons-material/Download';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { Button, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { formatDateTime } from '../../utils/format';
import AttachmentPreview from './AttachmentPreview';

/**
 * The files hanging off a case: what the reporter sent in and what the handling produced.
 * Uploading here always records evidence of the handling — the reporter's own files arrive with
 * the case itself and are never added after the fact.
 */
export default function CaseAttachments({ subject, onUpload, onDownload }) {
  const { t, i18n } = useTranslation();
  const attachments = subject.attachments ?? [];

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2">{t('cases.attachments')}</Typography>

      {attachments.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          {t('cases.noAttachments')}
        </Typography>
      )}

      {attachments.map((attachment) => (
        <Stack key={attachment.id} direction="row" spacing={1} alignItems="center">
          <AttachmentPreview caseId={subject.id} attachment={attachment} />

          <Typography variant="body2" sx={{ flexGrow: 1 }}>
            {attachment.fileName}
            <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
              {t(`enums.attachmentKind.${attachment.kind}`)} ·{' '}
              {formatDateTime(attachment.creationTime, i18n.language)}
            </Typography>
          </Typography>

          <Tooltip title={t('cases.download')}>
            <IconButton size="small" onClick={() => onDownload(subject, attachment)}>
              <DownloadIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      ))}

      {onUpload && (
        <Stack direction="row">
          <Button component="label" size="small" startIcon={<UploadFileIcon />}>
            {t('cases.uploadEvidence')}
            <input
              hidden
              type="file"
              accept="image/*,video/*,application/pdf"
              onChange={(event) => {
                const [file] = event.target.files ?? [];
                if (file) onUpload(subject, file);
                event.target.value = '';
              }}
            />
          </Button>
        </Stack>
      )}
    </Stack>
  );
}
