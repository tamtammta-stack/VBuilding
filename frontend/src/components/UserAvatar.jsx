import { Avatar } from '@mui/material';

/**
 * Initials avatar with a colour derived from the name, so the same person always gets the
 * same swatch across screens without storing anything.
 */
const PALETTE = ['#12b3a8', '#5b6ef5', '#f2994a', '#eb5757', '#9b51e0', '#2d9cdb', '#27ae60'];

function initials(label) {
  const words = (label ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

function colorFor(label) {
  let hash = 0;
  for (let i = 0; i < (label ?? '').length; i += 1) {
    hash = (hash * 31 + label.charCodeAt(i)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length];
}

export default function UserAvatar({ name, size = 36, sx }) {
  const label = name || '?';
  return (
    <Avatar
      sx={{
        width: size,
        height: size,
        bgcolor: colorFor(label),
        color: '#fff',
        fontSize: size * 0.4,
        fontWeight: 600,
        ...sx,
      }}
    >
      {initials(label)}
    </Avatar>
  );
}
