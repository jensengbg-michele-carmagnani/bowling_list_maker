export type WhatsappItem = {
  name: string;
  quantity: number;
  unit: string;
  notes?: string;
};

export function buildWhatsappText(companyName: string, items: WhatsappItem[]) {
  const lines = items.map((item) => {
    const note = item.notes?.trim();
    return `• ${item.name}: ${item.quantity} ${item.unit}${note ? ` (${note})` : ""}`;
  });
  return `Ordine Bowling Verona\nPer: ${companyName.trim()}\n\n${lines.join("\n")}`;
}

export function buildWhatsappLinks(text: string) {
  const encoded = encodeURIComponent(text);
  return {
    app: `whatsapp://send?text=${encoded}`,
    universal: `https://wa.me/?text=${encoded}`,
    web: `https://web.whatsapp.com/send?text=${encoded}`
  };
}

/** iPadOS reports a Mac user agent, so touch support is needed to recognize it. */
export function isMobileDevice(userAgent: string, maxTouchPoints = 0) {
  return /Android|iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/i.test(userAgent) && maxTouchPoints > 1);
}

/** Phones open the app from the universal link, computers from the app link. */
export function chooseWhatsappLink(text: string, isMobile: boolean) {
  const links = buildWhatsappLinks(text);
  return isMobile ? links.universal : links.app;
}
