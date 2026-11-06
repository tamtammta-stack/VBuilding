import FactCheckIcon from '@mui/icons-material/FactCheck';
import { Button, Paper, Stack } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  ATTACHMENT_KIND,
  apartmentsApi,
  caseAttachmentsApi,
  casesApi,
  issueGroupsApi,
} from '../../api';
import { F } from '../../api/features';
import NoticeBar from '../../components/NoticeBar';
import PageHeader from '../../components/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { useLookup, useNotice } from '../../hooks';
import {
  attachmentSizeError,
  caseDraftOf,
  casePayloadOf,
  defaultReporterKind,
  emptyCaseDraft,
} from './caseRules';
import CreateCaseForm from './CreateCaseForm';

/** Mockup 17.1 — the form a resident uses to raise a case. */
export default function CreateCasePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const notice = useNotice();
  const { featureValue, hasRole } = useAuth();

  const [draft, setDraft] = useState(() => emptyCaseDraft('', defaultReporterKind(hasRole)));
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Null when the plan promises no ceiling, which is also what a profile without the feature says.
  const maxAttachmentMegabytes = featureValue(F.attachments.maxFileMegabytes);

  const { options: issueGroups } = useLookup(() => issueGroupsApi.lookup(), []);
  const { options: apartments } = useLookup(
    () => apartmentsApi.lookup(draft.buildingId),
    [draft.buildingId],
    Boolean(draft.buildingId),
  );

  function updateDraft(field, value) {
    setDraft((previous) => ({
      ...previous,
      [field]: value,
      // A group belongs to exactly one kind of case, and an apartment to one building, so the
      // dependent choice is dropped rather than left pointing at something that no longer fits.
      ...(field === 'caseType' ? { issueGroupId: '' } : null),
      ...(field === 'buildingId' ? { locationApartmentId: '' } : null),
    }));
  }

  /**
   * Refuses a file the plan is too small for at the moment it is picked, rather than after the
   * case has been created and the upload has spent a minute on a phone connection to be rejected.
   */
  function chooseFile(next) {
    const tooLarge = attachmentSizeError(next, maxAttachmentMegabytes, t);
    if (tooLarge) {
      notice.showWarning(tooLarge);
      return;
    }
    setFile(next);
  }

  /**
   * Written out instead of wrapped in `notice.run` because the success banner quotes the case
   * number the server allocated, which `run`'s fixed success message cannot express.
   */
  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const created = await casesApi.create(casePayloadOf(draft));
      if (file) await caseAttachmentsApi.upload(created.id, file, ATTACHMENT_KIND.report);

      setDraft(caseDraftOf(created));
      setFile(null);
      notice.showSuccess(t('cases.createSuccess', { code: created.code }));
    } catch (error) {
      notice.showError(error);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Stack spacing={2}>
      <PageHeader
        title={t('cases.createTitle')}
        subtitle={t('cases.createSubtitle')}
        actions={
          <Button startIcon={<FactCheckIcon />} onClick={() => navigate('/cases/mine')}>
            {t('cases.myTitle')}
          </Button>
        }
      />

      <NoticeBar notice={notice.notice} onClose={notice.clear} />

      <Paper sx={{ p: 3, maxWidth: 720 }}>
        <form onSubmit={handleSubmit}>
          <Stack spacing={2}>
            <CreateCaseForm
              draft={draft}
              onChange={updateDraft}
              issueGroups={issueGroups}
              apartments={apartments}
              attachment={{ file, onChange: chooseFile }}
            />

            <Stack direction="row" justifyContent="flex-end">
              <Button
                type="submit"
                variant="contained"
                disabled={
                  submitting ||
                  !draft.buildingId ||
                  !draft.issueGroupId ||
                  !draft.locationText.trim() ||
                  !draft.content.trim()
                }
              >
                {t('cases.submit')}
              </Button>
            </Stack>
          </Stack>
        </form>
      </Paper>
    </Stack>
  );
}
