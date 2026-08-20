import { MenuItem, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import api from '../api/client';

/**
 * Dropdown chọn tòa nhà dùng chung cho các màn hình master data.
 * Tự chọn tòa đầu tiên để màn hình luôn có dữ liệu ngay khi mở.
 */
export default function BuildingFilter({ value, onChange, allowAll = false, sx }) {
  const [buildings, setBuildings] = useState([]);

  useEffect(() => {
    let mounted = true;
    api
      .get('/api/app/building')
      .then(({ data }) => {
        if (!mounted) return;
        const items = data.items ?? [];
        setBuildings(items);
        if (!value && !allowAll && items.length > 0) onChange(items[0].id);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Chưa nạp xong danh sách thì chưa render select để tránh cảnh báo "out-of-range value" của MUI.
  if (buildings.length === 0) return null;

  return (
    <TextField
      select
      size="small"
      label="Tòa nhà"
      value={buildings.some((b) => b.id === value) ? value : ''}
      onChange={(e) => onChange(e.target.value || null)}
      sx={{ minWidth: 220, ...sx }}
    >
      {allowAll && <MenuItem value="">Tất cả</MenuItem>}
      {buildings.map((b) => (
        <MenuItem key={b.id} value={b.id}>
          {b.name}
        </MenuItem>
      ))}
    </TextField>
  );
}
