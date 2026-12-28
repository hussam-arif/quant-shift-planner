const euros = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});
const numbers = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });

export const formatEuros = (value: number) => euros.format(value);
export const formatNumber = (value: number) => numbers.format(value);
export const plural = (count: number, one: string, many = `${one}s`) =>
  `${formatNumber(count)} ${count === 1 ? one : many}`;
