const pesoFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function formatCurrency(priceInCentavos: number): string {
  return pesoFormatter.format(priceInCentavos / 100)
}