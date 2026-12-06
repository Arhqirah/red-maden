/** Fælles formatering til dansk visning */
export const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("da-DK", { hour: "2-digit", minute: "2-digit" });

export const kr = (n: number) => `${n.toLocaleString("da-DK")} kr.`;

export const num = (n: number) => n.toLocaleString("da-DK", { maximumFractionDigits: 1 });
