// Giá trị enum khớp với backend (VBuilding.Api.Domain.Entities).

export const ApartmentStatus = {
  0: 'Trống',
  1: 'Đang ở',
  2: 'Cho thuê',
  3: 'Đang sửa chữa',
};

export const ApartmentStatusColor = {
  0: 'default',
  1: 'success',
  2: 'info',
  3: 'warning',
};

export const ResidentType = {
  0: 'Chủ hộ',
  1: 'Người thuê',
  2: 'Thành viên',
  3: 'Được ủy quyền',
};

export const Gender = {
  0: 'Chưa rõ',
  1: 'Nam',
  2: 'Nữ',
};

export const VehicleType = {
  0: 'Xe máy',
  1: 'Ô tô',
  2: 'Xe đạp',
  3: 'Xe điện',
  9: 'Khác',
};

export const options = (map) =>
  Object.entries(map).map(([value, label]) => ({ value: Number(value), label }));

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString('vi-VN') : '';
