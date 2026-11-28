import { Link2, Share2 } from "lucide-react";
import { Button } from "@/ui/button";
import {
  ActionSheet,
  ActionSheetButton,
  SHEET_ITEM,
} from "./action-sheet";
import { shareHref, type ShareNetwork } from "./share-links";

const NETWORKS: ReadonlyArray<{ network: ShareNetwork; label: string }> = [
  { network: "whatsapp", label: "WhatsApp" },
  { network: "telegram", label: "Telegram" },
  { network: "x", label: "X" },
  { network: "email", label: "Email" },
  { network: "sms", label: "SMS" },
];

interface ShareMenuProps {
  url: string;
  words: string;
  onCopyLink: () => void;
}

export function ShareMenu({ url, words, onCopyLink }: ShareMenuProps) {
  const message = { url, text: words };

  return (
    <ActionSheet
      title="Share"
      description="Send this cell to someone."
      trigger={
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="min-h-11 w-full gap-2 px-0"
          aria-label="Share"
          data-testid="share-action"
        >
          <Share2 aria-hidden="true" />
        </Button>
      }
    >
      {(close) => (
        <>
          {NETWORKS.map(({ network, label }) => (
            <Button
              key={network}
              asChild
              variant="ghost"
              className={SHEET_ITEM}
            >
              <a
                href={shareHref(network, message)}
                target="_blank"
                rel="noopener noreferrer"
                data-testid={`share-${network}`}
                onClick={close}
              >
                {label}
              </a>
            </Button>
          ))}
          <ActionSheetButton
            data-testid="share-copy-link"
            onClick={() => {
              onCopyLink();
              close();
            }}
          >
            <Link2 aria-hidden="true" />
            Copy link
          </ActionSheetButton>
        </>
      )}
    </ActionSheet>
  );
}
