import { useRef, useState } from "react";
import { Copy, Ellipsis, Hash, MapPin, QrCode } from "lucide-react";
import { Button } from "@/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/ui/dialog";
import { ActionSheet, ActionSheetButton } from "./action-sheet";
import { CellQrCode } from "./cell-qr-code";

interface MoreMenuProps {
  words: string;
  qrUrl: string;
  onCopyLink: () => void;
  onCopyCoordinates: () => void;
  onCopyShortCode: () => void;
}

export function MoreMenu({
  words,
  qrUrl,
  onCopyLink,
  onCopyCoordinates,
  onCopyShortCode,
}: MoreMenuProps) {
  const [qrOpen, setQrOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <ActionSheet
        title="More actions"
        description="Copy, share or show this cell."
        trigger={
          <Button
            ref={triggerRef}
            type="button"
            variant="outline"
            size="lg"
            className="min-h-11 w-full gap-2 px-0"
            aria-label="More actions"
            data-testid="more-action"
          >
            <Ellipsis aria-hidden="true" />
          </Button>
        }
      >
        {(close) => (
          <>
            <ActionSheetButton
              data-testid="more-copy-link"
              onClick={() => {
                onCopyLink();
                close();
              }}
            >
              <Copy aria-hidden="true" />
              Copy link
            </ActionSheetButton>
            <ActionSheetButton
              data-testid="more-copy-coordinates"
              onClick={() => {
                onCopyCoordinates();
                close();
              }}
            >
              <MapPin aria-hidden="true" />
              Copy coordinates
            </ActionSheetButton>
            <ActionSheetButton
              data-testid="more-copy-short-code"
              onClick={() => {
                onCopyShortCode();
                close();
              }}
            >
              <Hash aria-hidden="true" />
              Copy short code
            </ActionSheetButton>
            <ActionSheetButton
              data-testid="more-qr"
              onClick={() => {
                close();
                window.setTimeout(() => setQrOpen(true), 0);
              }}
            >
              <QrCode aria-hidden="true" />
              QR code
            </ActionSheetButton>
          </>
        )}
      </ActionSheet>

      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent
          data-testid="qr-dialog"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            triggerRef.current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>QR code</DialogTitle>
            <DialogDescription>
              Scan to open this cell&apos;s address.
            </DialogDescription>
          </DialogHeader>
          <CellQrCode value={qrUrl} />
          <p className="break-all text-center text-sm text-muted-foreground">
            {words}
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}
