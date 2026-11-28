import { Link2, Share2 } from "lucide-react";
import { Button } from "@/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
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
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="min-h-11 gap-2 px-3"
          aria-label="Share"
          data-testid="share-action"
        >
          <Share2 aria-hidden="true" />
          Share
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-52">
        {NETWORKS.map(({ network, label }) => (
          <DropdownMenuItem key={network} asChild className="min-h-11">
            <a
              href={shareHref(network, message)}
              target="_blank"
              rel="noopener noreferrer"
              data-testid={`share-${network}`}
            >
              {label}
            </a>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="min-h-11 gap-2"
          onSelect={onCopyLink}
          data-testid="share-copy-link"
        >
          <Link2 aria-hidden="true" />
          Copy link
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
