export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function dayLabel(key: string, today: Date): string {
  if (key === dayKey(today)) {
    return 'Hoje';
  }
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (key === dayKey(yesterday)) {
    return 'Ontem';
  }
  const [year, month, day] = key.split('-');
  return `${day}/${month}/${year}`;
}
