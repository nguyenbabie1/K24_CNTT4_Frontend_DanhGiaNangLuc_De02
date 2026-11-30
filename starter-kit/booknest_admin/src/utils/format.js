export function formatPrice(price) {
  const num = Number(price);
  if (Number.isNaN(num)) return '';
  return `${num.toLocaleString('vi-VN')} ₫`;
}
