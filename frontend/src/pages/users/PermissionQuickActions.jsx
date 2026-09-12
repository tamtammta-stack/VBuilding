import { Box, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';

/** Three ways to fill the drawer in one go, offered only when the drawer is editable. */
export default function PermissionQuickActions({ permissions, users, excludeId }) {
  const { t } = useTranslation();

  return (
    <Box sx={{ px: 3, pb: 2 }}>
      <Typography variant="subtitle2" gutterBottom>
        {t('permissions.quickActions')}
      </Typography>

      <Stack
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' },
          gap: 1.25,
          alignItems: 'stretch',
        }}
      >
        <PresetCard
          title={t('permissions.fromScratch')}
          hint={t('permissions.fromScratchHint')}
          onClick={permissions.clearAll}
        />
        <PresetCard
          title={t('permissions.grantAll')}
          hint={t('permissions.grantAllHint')}
          onClick={permissions.grantAll}
        />

        <TextField
          select
          size="small"
          label={t('permissions.copyFrom')}
          value={permissions.copyFrom}
          onChange={(event) => permissions.copyFromUser(event.target.value)}
        >
          <MenuItem value="">{t('common.none')}</MenuItem>
          {users
            .filter((candidate) => candidate.id !== excludeId)
            .map((candidate) => (
              <MenuItem key={candidate.id} value={candidate.id}>
                {candidate.userName}
              </MenuItem>
            ))}
        </TextField>
      </Stack>
    </Box>
  );
}

function PresetCard({ title, hint, onClick }) {
  return (
    <Paper variant="outlined" onClick={onClick} sx={{ p: 1.5, cursor: 'pointer' }}>
      <Typography variant="body2" fontWeight={600}>
        {title}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {hint}
      </Typography>
    </Paper>
  );
}
