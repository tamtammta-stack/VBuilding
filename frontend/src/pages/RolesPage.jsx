import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Divider,
  FormControlLabel,
  Grid,
  InputAdornment,
  LinearProgress,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SearchIcon from '@mui/icons-material/Search';
import UndoIcon from '@mui/icons-material/Undo';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api, { errorMessage } from '../api/client';
import PageHeader from '../components/PageHeader';
import { P } from '../api/permissions';
import { useAuth } from '../context/AuthContext';

/**
 * Permission matrix backed by ABP's PermissionManagement module:
 * GET/PUT /api/permission-management/permissions?providerName=R&providerKey={roleName}
 */
export default function RolesPage() {
  const { t } = useTranslation();
  const { can } = useAuth();
  const editable = can(P.roles.managePermissions);

  const [roles, setRoles] = useState([]);
  const [selected, setSelected] = useState(null);
  const [groups, setGroups] = useState([]);
  const [granted, setGranted] = useState([]); // what the server currently has
  const [checked, setChecked] = useState([]); // what the user sees right now
  const [filter, setFilter] = useState('');
  const [expanded, setExpanded] = useState([]);
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api
      .get('/api/identity/roles/all')
      .then(({ data }) => {
        const items = data.items ?? [];
        setRoles(items);
        if (items.length > 0) selectRole(items[0]);
      })
      .catch((e) => setMessage({ type: 'error', text: errorMessage(e) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function selectRole(role) {
    setSelected(role);
    setMessage(null);
    setFilter('');
    setLoading(true);
    try {
      const { data } = await api.get('/api/permission-management/permissions', {
        params: { providerName: 'R', providerKey: role.name },
      });
      const loadedGroups = data.groups ?? [];
      const grantedNames = loadedGroups
        .flatMap((g) => g.permissions)
        .filter((p) => p.isGranted)
        .map((p) => p.name);

      setGroups(loadedGroups);
      setGranted(grantedNames);
      setChecked(grantedNames);
      setExpanded(loadedGroups.map((g) => g.name)); // start expanded so nothing is hidden
    } catch (e) {
      setMessage({ type: 'error', text: errorMessage(e) });
    } finally {
      setLoading(false);
    }
  }

  // Groups narrowed down by the search box; empty groups disappear.
  const visibleGroups = useMemo(() => {
    const keyword = filter.trim().toLowerCase();
    if (!keyword) return groups;

    return groups
      .map((group) => ({
        ...group,
        permissions: group.permissions.filter(
          (p) =>
            p.displayName?.toLowerCase().includes(keyword) || p.name.toLowerCase().includes(keyword),
        ),
      }))
      .filter((group) => group.permissions.length > 0);
  }, [groups, filter]);

  const allPermissions = useMemo(() => groups.flatMap((g) => g.permissions), [groups]);
  const changedCount = useMemo(() => {
    const before = new Set(granted);
    const after = new Set(checked);
    return allPermissions.filter((p) => before.has(p.name) !== after.has(p.name)).length;
  }, [granted, checked, allPermissions]);

  function toggle(name) {
    setChecked((prev) => (prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name]));
  }

  function toggleGroup(group) {
    const names = group.permissions.map((p) => p.name);
    const allChecked = names.every((n) => checked.includes(n));
    setChecked((prev) =>
      allChecked ? prev.filter((n) => !names.includes(n)) : [...new Set([...prev, ...names])],
    );
  }

  /** Applies to what is currently on screen, so it never touches permissions hidden by the search. */
  function toggleAll(value) {
    const names = visibleGroups.flatMap((g) => g.permissions).map((p) => p.name);
    setChecked((prev) =>
      value ? [...new Set([...prev, ...names])] : prev.filter((n) => !names.includes(n)),
    );
  }

  function toggleExpanded(groupName) {
    setExpanded((prev) =>
      prev.includes(groupName) ? prev.filter((g) => g !== groupName) : [...prev, groupName],
    );
  }

  async function save() {
    try {
      const permissions = allPermissions.map((p) => ({
        name: p.name,
        isGranted: checked.includes(p.name),
      }));

      await api.put(
        '/api/permission-management/permissions',
        { permissions },
        { params: { providerName: 'R', providerKey: selected.name } },
      );

      setGranted(checked);
      setMessage({ type: 'success', text: t('roles.saved') });
    } catch (e) {
      setMessage({ type: 'error', text: errorMessage(e) });
    }
  }

  return (
    <Stack spacing={2}>
      <PageHeader
        title={t('roles.title')}
        subtitle={
          selected
            ? t('roles.totalGranted', { granted: checked.length, total: allPermissions.length })
            : undefined
        }
      />

      {message && (
        <Alert severity={message.type} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}

      <Grid container spacing={2}>
        {/* Role list */}
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent sx={{ p: 1 }}>
              <List dense disablePadding>
                {roles.map((role) => {
                  const isSelected = role.id === selected?.id;
                  return (
                    <ListItemButton
                      key={role.id}
                      selected={isSelected}
                      onClick={() => {
                        // Switching roles would drop pending edits, so ask first.
                        if (changedCount > 0 && !window.confirm(t('roles.discardConfirm'))) return;
                        selectRole(role);
                      }}
                    >
                      <ListItemText
                        primary={
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Typography variant="body2" fontWeight={isSelected ? 700 : 500}>
                              {role.name}
                            </Typography>
                            {role.isStatic && (
                              <Chip label={t('roles.system')} size="small" variant="outlined" />
                            )}
                            {role.isDefault && (
                              <Chip label={t('roles.default')} size="small" color="primary" />
                            )}
                          </Stack>
                        }
                      />
                    </ListItemButton>
                  );
                })}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Permission tree */}
        <Grid item xs={12} md={9}>
          <Card>
            {loading && <LinearProgress />}
            <CardContent>
              {!selected && <Typography>{t('roles.selectRole')}</Typography>}

              {selected && (
                <>
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={2}
                    alignItems={{ sm: 'center' }}
                  >
                    <Typography variant="h6" sx={{ flexGrow: 1 }}>
                      {selected.name}
                    </Typography>

                    <TextField
                      size="small"
                      placeholder={t('roles.searchPermission')}
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchIcon fontSize="small" />
                          </InputAdornment>
                        ),
                      }}
                      sx={{ minWidth: 240 }}
                    />
                  </Stack>

                  <Stack direction="row" spacing={1} sx={{ mt: 2 }} flexWrap="wrap" useFlexGap>
                    <Button size="small" onClick={() => setExpanded(groups.map((g) => g.name))}>
                      {t('roles.expandAll')}
                    </Button>
                    <Button size="small" onClick={() => setExpanded([])}>
                      {t('roles.collapseAll')}
                    </Button>
                    <Box sx={{ flexGrow: 1 }} />
                    <Button size="small" disabled={!editable} onClick={() => toggleAll(true)}>
                      {t('roles.selectAll')}
                    </Button>
                    <Button size="small" disabled={!editable} onClick={() => toggleAll(false)}>
                      {t('roles.clearAll')}
                    </Button>
                  </Stack>

                  {!editable && (
                    <Alert severity="info" sx={{ mt: 2 }}>
                      {t('roles.readOnly')}
                    </Alert>
                  )}

                  <Divider sx={{ my: 2 }} />

                  {visibleGroups.length === 0 && (
                    <Typography variant="body2" color="text.secondary">
                      {t('roles.noMatch')}
                    </Typography>
                  )}

                  {visibleGroups.map((group) => {
                    const names = group.permissions.map((p) => p.name);
                    const grantedInGroup = names.filter((n) => checked.includes(n)).length;
                    const allChecked = grantedInGroup === names.length;

                    return (
                      <Accordion
                        key={group.name}
                        expanded={expanded.includes(group.name)}
                        onChange={() => toggleExpanded(group.name)}
                        disableGutters
                        elevation={0}
                        sx={{ border: 1, borderColor: 'divider', mb: 1, '&:before': { display: 'none' } }}
                      >
                        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                          <Stack
                            direction="row"
                            spacing={1.5}
                            alignItems="center"
                            sx={{ width: '100%', pr: 1 }}
                          >
                            <Checkbox
                              size="small"
                              disabled={!editable}
                              checked={allChecked}
                              indeterminate={grantedInGroup > 0 && !allChecked}
                              onClick={(e) => e.stopPropagation()}
                              onChange={() => toggleGroup(group)}
                            />
                            <Typography fontWeight={600} sx={{ flexGrow: 1 }}>
                              {group.displayName}
                            </Typography>
                            <Chip
                              size="small"
                              color={grantedInGroup === 0 ? 'default' : 'primary'}
                              variant={allChecked ? 'filled' : 'outlined'}
                              label={t('roles.granted', {
                                granted: grantedInGroup,
                                total: names.length,
                              })}
                            />
                          </Stack>
                        </AccordionSummary>

                        <AccordionDetails sx={{ pt: 0 }}>
                          <Grid container spacing={1}>
                            {group.permissions.map((permission) => (
                              <Grid item xs={12} sm={6} lg={4} key={permission.name}>
                                <Tooltip title={permission.name} placement="top-start">
                                  <FormControlLabel
                                    sx={{
                                      m: 0,
                                      width: '100%',
                                      borderRadius: 1,
                                      pl: permission.parentName ? 3 : 0,
                                      '&:hover': { bgcolor: 'action.hover' },
                                    }}
                                    control={
                                      <Checkbox
                                        size="small"
                                        disabled={!editable}
                                        checked={checked.includes(permission.name)}
                                        onChange={() => toggle(permission.name)}
                                      />
                                    }
                                    label={
                                      <Typography variant="body2">
                                        {permission.displayName}
                                      </Typography>
                                    }
                                  />
                                </Tooltip>
                              </Grid>
                            ))}
                          </Grid>
                        </AccordionDetails>
                      </Accordion>
                    );
                  })}
                </>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Sticky save bar, only while there is something to save */}
      {editable && changedCount > 0 && (
        <Paper
          elevation={8}
          sx={{
            position: 'sticky',
            bottom: 16,
            p: 1.5,
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            border: 1,
            borderColor: 'divider',
          }}
        >
          <Typography variant="body2" sx={{ flexGrow: 1 }}>
            {t('roles.unsavedChanges', { count: changedCount })}
          </Typography>
          <Button startIcon={<UndoIcon />} onClick={() => setChecked(granted)}>
            {t('roles.discard')}
          </Button>
          <Button variant="contained" onClick={save}>
            {t('roles.savePermissions')}
          </Button>
        </Paper>
      )}
    </Stack>
  );
}
