import {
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
  List,
  ListItemButton,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import api, { errorMessage } from '../api/client';
import { P } from '../api/permissions';
import { useAuth } from '../context/AuthContext';

/**
 * Ma trận phân quyền dùng module PermissionManagement của ABP:
 * GET/PUT /api/permission-management/permissions?providerName=R&providerKey={roleName}
 */
export default function RolesPage() {
  const { can } = useAuth();

  const [roles, setRoles] = useState([]);
  const [selected, setSelected] = useState(null);
  const [groups, setGroups] = useState([]);
  const [checked, setChecked] = useState([]);
  const [message, setMessage] = useState(null);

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
    try {
      const { data } = await api.get('/api/permission-management/permissions', {
        params: { providerName: 'R', providerKey: role.name },
      });
      setGroups(data.groups ?? []);
      setChecked(
        (data.groups ?? [])
          .flatMap((g) => g.permissions)
          .filter((p) => p.isGranted)
          .map((p) => p.name),
      );
    } catch (e) {
      setMessage({ type: 'error', text: errorMessage(e) });
    }
  }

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

  async function save() {
    try {
      const permissions = groups
        .flatMap((g) => g.permissions)
        .map((p) => ({ name: p.name, isGranted: checked.includes(p.name) }));

      await api.put(
        '/api/permission-management/permissions',
        { permissions },
        { params: { providerName: 'R', providerKey: selected.name } },
      );

      setMessage({ type: 'success', text: 'Đã lưu phân quyền.' });
      selectRole(selected);
    } catch (e) {
      setMessage({ type: 'error', text: errorMessage(e) });
    }
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h5" fontWeight={700}>
        Vai trò &amp; phân quyền
      </Typography>

      {message && <Alert severity={message.type}>{message.text}</Alert>}

      <Grid container spacing={2}>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent sx={{ p: 0 }}>
              <List dense>
                {roles.map((r) => (
                  <ListItemButton
                    key={r.id}
                    selected={r.id === selected?.id}
                    onClick={() => selectRole(r)}
                  >
                    <ListItemText
                      primary={
                        <Stack direction="row" spacing={1} alignItems="center">
                          <span>{r.name}</span>
                          {r.isStatic && <Chip label="Hệ thống" size="small" />}
                          {r.isDefault && <Chip label="Mặc định" size="small" color="primary" />}
                        </Stack>
                      }
                    />
                  </ListItemButton>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              {!selected && <Typography>Chọn một vai trò để xem quyền.</Typography>}

              {selected && (
                <>
                  <Stack direction="row" alignItems="center" spacing={2}>
                    <Typography variant="h6" sx={{ flexGrow: 1 }}>
                      {selected.name}
                    </Typography>
                    {can(P.roles.managePermissions) && (
                      <Button variant="contained" onClick={save}>
                        Lưu phân quyền
                      </Button>
                    )}
                  </Stack>

                  <Divider sx={{ my: 2 }} />

                  {groups.map((group) => (
                    <Box key={group.name} sx={{ mb: 2 }}>
                      <FormControlLabel
                        control={
                          <Checkbox
                            size="small"
                            checked={group.permissions.every((p) => checked.includes(p.name))}
                            indeterminate={
                              group.permissions.some((p) => checked.includes(p.name)) &&
                              !group.permissions.every((p) => checked.includes(p.name))
                            }
                            onChange={() => toggleGroup(group)}
                          />
                        }
                        label={<Typography fontWeight={600}>{group.displayName}</Typography>}
                      />
                      <Box sx={{ pl: 4, display: 'flex', flexWrap: 'wrap' }}>
                        {group.permissions.map((p) => (
                          <FormControlLabel
                            key={p.name}
                            sx={{ width: 280 }}
                            control={
                              <Checkbox
                                size="small"
                                checked={checked.includes(p.name)}
                                onChange={() => toggle(p.name)}
                              />
                            }
                            label={
                              <Box>
                                <Typography variant="body2">{p.displayName}</Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {p.name}
                                </Typography>
                              </Box>
                            }
                          />
                        ))}
                      </Box>
                    </Box>
                  ))}
                </>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Stack>
  );
}
