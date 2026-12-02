export interface SampleReceiptSpec {
  id: string;
  donationAmount: number | null;
  totalAmount: number;
  variant: "standard" | "uppercase" | "arabic-mixed" | "no-sos";
}

export const SAMPLE_RECEIPTS: SampleReceiptSpec[] = [
  { id: "sample-1dt", donationAmount: 1.0, totalAmount: 24.85, variant: "standard" },
  { id: "sample-2_5dt", donationAmount: 2.5, totalAmount: 41.2, variant: "uppercase" },
  { id: "sample-5dt", donationAmount: 5.0, totalAmount: 68.4, variant: "arabic-mixed" },
  { id: "sample-nosos", donationAmount: null, totalAmount: 19.3, variant: "no-sos" },
];

/**
 * Generates an authentic thermal-paper supermarket receipt PNG in memory
 * for real server-side OCR testing (never persisted).
 */
export function generateSampleReceiptDataUrl(spec: SampleReceiptSpec): string {
  const canvas = document.createElement("canvas");
  canvas.width = 520;
  canvas.height = 760;
  const ctx = canvas.getContext("2d")!;

  // Thermal paper background
  ctx.fillStyle = "#F7F6F1";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle paper texture dots
  ctx.fillStyle = "rgba(35, 35, 35, 0.03)";
  for (let i = 0; i < 600; i++) {
    ctx.fillRect((i * 73) % 520, (i * 137) % 760, 2, 2);
  }

  ctx.fillStyle = "#1E293B";
  ctx.textAlign = "center";
  ctx.font = "bold 24px monospace";
  ctx.fillText("MARCHE SOLIDAIRE TUNIS", 260, 58);
  ctx.font = "15px monospace";
  ctx.fillText("AVENUE HABIB BOURGUIBA - TUNIS", 260, 86);
  ctx.fillText("TICKET CAISSE N° 0482-19", 260, 112);

  ctx.textAlign = "left";
  ctx.font = "16px monospace";
  ctx.fillText("----------------------------------------", 36, 146);

  const items: Array<[string, string]> = [
    ["LAIT DEMI-ECREME 1L x2", "2,700 DT"],
    ["PAIN COMPLET ARTISANAL", "1,450 DT"],
    ["HUILE D'OLIVE EXTRA 1L", "14,200 DT"],
    ["CAHIER GRAND FORMAT 96P", "3,500 DT"],
    ["POMMES DE TERRE 1KG", "2,000 DT"],
  ];

  let y = 186;
  for (const [label, price] of items) {
    ctx.fillText(label, 40, y);
    ctx.textAlign = "right";
    ctx.fillText(price, 480, y);
    ctx.textAlign = "left";
    y += 38;
  }

  ctx.fillText("----------------------------------------", 36, y + 10);
  y += 50;

  ctx.fillText("SOUS-TOTAL ACHATS", 40, y);
  ctx.textAlign = "right";
  const subTotal = spec.donationAmount
    ? spec.totalAmount - spec.donationAmount
    : spec.totalAmount;
  ctx.fillText(`${subTotal.toFixed(3).replace(".", ",")} DT`, 480, y);
  ctx.textAlign = "left";
  y += 42;

  if (spec.donationAmount !== null) {
    ctx.fillStyle = "#0F172A";
    ctx.font = "bold 17px monospace";
    const donLabel =
      spec.variant === "uppercase"
        ? "DON VOLONTAIRE SOS"
        : spec.variant === "arabic-mixed"
          ? "Don volontaire SOS Villages"
          : "Don volontaire SOS";
    ctx.fillText(donLabel, 40, y);
    ctx.textAlign = "right";
    ctx.fillText(`${spec.donationAmount.toFixed(3).replace(".", ",")} DT`, 480, y);
    ctx.textAlign = "left";
    y += 44;
  }

  ctx.fillStyle = "#1E293B";
  ctx.font = "16px monospace";
  ctx.fillText("========================================", 36, y);
  y += 42;

  ctx.font = "bold 22px monospace";
  ctx.fillText("TOTAL A PAYER", 40, y);
  ctx.textAlign = "right";
  ctx.fillText(`${spec.totalAmount.toFixed(3).replace(".", ",")} DT`, 480, y);

  ctx.textAlign = "center";
  ctx.font = "14px monospace";
  ctx.fillStyle = "#475569";
  ctx.fillText("SPECIMEN DE DEMONSTRATION HACKATHON", 260, 675);
  ctx.fillText("MERCI DE VOTRE VISITE", 260, 705);

  return canvas.toDataURL("image/png");
}
