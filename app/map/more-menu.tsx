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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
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
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={triggerRef}
            type="button"
            variant="outline"
            size="lg"
            className="min-h-11 gap-2 px-3"
            aria-label="More actions"
            data-testid="more-action"
          >
            <Ellipsis aria-hidden="true" />
            More
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem
            className="min-h-11 gap-2"
            onSelect={onCopyLink}
            data-testid="more-copy-link"
          >
            <Copy aria-hidden="true" />
            Copy link
          </DropdownMenuItem>
          <DropdownMenuItem
            className="min-h-11 gap-2"
            onSelect={onCopyCoordinates}
            data-testid="more-copy-coordinates"
          >
            <MapPin aria-hidden="true" />
            Copy coordinates
          </DropdownMenuItem>
          <DropdownMenuItem
            className="min-h-11 gap-2"
            onSelect={onCopyShortCode}
            data-testid="more-copy-short-code"
          >
            <Hash aria-hidden="true" />
            Copy short code
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="min-h-11 gap-2"
            onSelect={() => setQrOpen(true)}
            data-testid="more-qr"
          >
            <QrCode aria-hidden="true" />
            QR code
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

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
