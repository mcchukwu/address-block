import { QRCodeSVG } from "qrcode.react";

export function CellQrCode({ value }: { value: string }) {
  return (
    <div data-testid="qr-code" data-value={value} className="mx-auto w-fit">
      <QRCodeSVG
        value={value}
        size={192}
        level="M"
        marginSize={4}
        bgColor="var(--qr-background)"
        fgColor="var(--qr-foreground)"
        title={`QR code for ${value}`}
      />
    </div>
  );
}
