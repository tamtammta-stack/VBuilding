import AttachFileIcon from '@mui/icons-material/AttachFile';
import ClearIcon from '@mui/icons-material/Clear';
import { Button, Chip, ListSubheader, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import BuildingFilter from '../../components/BuildingFilter';
import {
  caseTypeOptions,
  issueGroupSections,
  issueGroupsOfType,
  reporterKindOptions,
  slaCommitmentLabel,
} from './caseRules';

const CONTENT_ROWS = 4;

/**
 * The fields a resident fills in. Deliberately short: who is reporting, from which apartment and
 * at what time are all decided by the server, so putting them on the form would only invite
 * somebody to file a case under another name.
 */
export default function CreateCaseForm({ draft, onChange, issueGroups, apartments, attachment }) {
  const { t } = useTranslation();

  const groups = issueGroupsOfType(issueGroups, draft.caseType);
  const selectedGroup = groups.find((group) => group.id === draft.issueGroupId);

  return (
    <Stack spacing={2}>
      <BuildingFilter
        value={draft.buildingId}
        onChange={(value) => onChange('buildingId', value)}
      />

      <TextField
        select
        label={t('cases.caseType')}
        value={draft.caseType}
        onChange={(event) => onChange('caseType', Number(event.target.value))}
      >
        {caseTypeOptions(t).map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        select
        required
        label={t('cases.issueGroup')}
        value={draft.issueGroupId}
        onChange={(event) => onChange('issueGroupId', event.target.value)}
        helperText={slaCommitmentLabel(selectedGroup, t) || undefined}
      >
        {/* A flat list, not nested elements: a Select only matches items it finds directly. */}
        {issueGroupSections(issueGroups, draft.caseType, t).flatMap((section) => [
          <ListSubheader key={`department-${section.department}`}>{section.label}</ListSubheader>,
          ...section.groups.map((group) => (
            <MenuItem key={group.id} value={group.id} sx={{ pl: 4 }}>
              {group.name}
            </MenuItem>
          )),
        ])}
      </TextField>

      <TextField
        select
        required
        label={t('cases.reporterKind')}
        helperText={t('cases.reporterKindHint')}
        value={draft.reporterKind}
        onChange={(event) => onChange('reporterKind', Number(event.target.value))}
      >
        {reporterKindOptions(t).map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        select
        label={t('cases.apartment')}
        value={draft.locationApartmentId}
        onChange={(event) => onChange('locationApartmentId', event.target.value)}
      >
        <MenuItem value="">{t('common.none')}</MenuItem>
        {apartments.map((apartment) => (
          <MenuItem key={apartment.id} value={apartment.id}>
            {apartment.code}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        required
        label={t('cases.location')}
        placeholder={t('cases.locationHint')}
        value={draft.locationText}
        onChange={(event) => onChange('locationText', event.target.value)}
      />

      <TextField
        required
        multiline
        rows={CONTENT_ROWS}
        label={t('cases.content')}
        placeholder={t('cases.contentHint')}
        value={draft.content}
        onChange={(event) => onChange('content', event.target.value)}
      />

      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
        <Button component="label" variant="outlined" startIcon={<AttachFileIcon />}>
          {t('cases.chooseFile')}
          <input
            hidden
            type="file"
            accept="image/*,video/*"
            // Clearing on click lets the same file be picked again after it was removed; the
            // input keeps its value otherwise and fires no change event for an identical pick.
            onClick={(event) => {
              event.target.value = '';
            }}
            onChange={(event) => attachment.onChange(event.target.files?.[0] ?? null)}
          />
        </Button>

        {attachment.file ? (
          <Chip
            label={attachment.file.name}
            onDelete={() => attachment.onChange(null)}
            deleteIcon={<ClearIcon />}
          />
        ) : (
          <Typography variant="body2" color="text.secondary">
            {t('cases.attachHint')}
          </Typography>
        )}
      </Stack>
    </Stack>
  );
}
