import { useRef, useState } from "react";
import { Link } from "react-router";
import {
  Activity,
  Copy,
  Ellipsis,
  FileText,
  Flag,
  Hash,
  MapPin,
  QrCode,
  Shield,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/ui/dialog";
import {
  PRIVACY_PATH,
  REPORT_ADDRESS_URL,
  STATUS_URL,
  TERMS_PATH,
} from "../site-links";
import { ActionButton } from "./action-button";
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
          <ActionButton
            ref={triggerRef}
            icon={<Ellipsis aria-hidden="true" />}
            label="More actions"
            data-testid="more-action"
          />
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
            <ActionSheetButton asChild data-testid="more-privacy">
              <Link to={PRIVACY_PATH} onClick={close}>
                <Shield aria-hidden="true" />
                Privacy
              </Link>
            </ActionSheetButton>
            <ActionSheetButton asChild data-testid="more-terms">
              <Link to={TERMS_PATH} onClick={close}>
                <FileText aria-hidden="true" />
                Terms
              </Link>
            </ActionSheetButton>
            <ActionSheetButton asChild data-testid="more-status">
              <a
                href={STATUS_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={close}
              >
                <Activity aria-hidden="true" />
                Status
              </a>
            </ActionSheetButton>
            <ActionSheetButton asChild data-testid="more-report">
              <a href={REPORT_ADDRESS_URL} onClick={close}>
                <Flag aria-hidden="true" />
                Report an address
              </a>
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
