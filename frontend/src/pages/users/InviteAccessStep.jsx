import { Box, Divider, MenuItem, Paper, Radio, Stack, TextField, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { roleLabel } from '../../utils/roles';

/** Second step of the invite wizard: what the invited people get once they accept. */
export default function InviteAccessStep({ invite, roles, buildings }) {
  const { t } = useTranslation();

  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="subtitle2" gutterBottom>
          {t('invitations.role')}
        </Typography>
        <Stack
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            gap: 1.25,
          }}
        >
          {roles.map((role) => (
            <RoleCard
              key={role.id}
              role={role}
              selected={invite.role === role.name}
              onSelect={() => invite.setRole(role.name)}
            />
          ))}
        </Stack>
      </Box>

      <Divider />

      <TextField
        select
        label={t('invitations.assignBuilding')}
        value={invite.buildingId}
        onChange={(event) => invite.setBuildingId(event.target.value)}
        helperText={t('invitations.assignBuildingHint')}
      >
        <MenuItem value="">{t('common.none')}</MenuItem>
        {buildings.map((building) => (
          <MenuItem key={building.id} value={building.id}>
            {building.name}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        type="date"
        label={t('invitations.expiresAt')}
        value={invite.expiresAt}
        onChange={(event) => invite.setExpiresAt(event.target.value)}
        InputLabelProps={{ shrink: true }}
        helperText={t('invitations.expiresAtHint')}
      />
    </Stack>
  );
}

/** One selectable role. Roles the app does not describe fall back to a generic caption. */
function RoleCard({ role, selected, onSelect }) {
  const { t } = useTranslation();

  return (
    <Paper
      variant="outlined"
      onClick={onSelect}
      sx={{
        p: 1.5,
        display: 'flex',
        gap: 1,
        cursor: 'pointer',
        borderColor: (theme) => (selected ? theme.palette.primary.main : theme.palette.divider),
        bgcolor: (theme) => (selected ? alpha(theme.palette.primary.main, 0.06) : 'transparent'),
      }}
    >
      <Radio size="small" checked={selected} sx={{ p: 0, mt: 0.25 }} />
      <Box>
        <Typography variant="body2" fontWeight={600}>
          {roleLabel(t, role.name)}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {t(`roleDescriptions.${role.name}`, { defaultValue: t('invitations.customRole') })}
        </Typography>
      </Box>
    </Paper>
  );
}
