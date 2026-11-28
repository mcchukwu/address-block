import { useEffect, useState } from "react";
import { Share2 } from "lucide-react";
import { cellCenterFor, type CellId } from "#spec/grid";
import { Button } from "@/ui/button";
import { brand } from "../brand";
import { addressFor } from "./cell-address";
import { DirectionsMenu } from "./directions-menu";
import { MoreMenu } from "./more-menu";
import { SaveToggle } from "./save-toggle";
import { ShareMenu } from "./share-menu";
import { cellAddressUrl, coordinatesText, shortCodeFor } from "./share-links";

interface ActionRowProps {
  selectedCell: CellId | null;
}

interface BrowserContext {
  origin: string;
  nativeShare: boolean;
}

export function ActionRow({ selectedCell }: ActionRowProps) {
  const address = addressFor(selectedCell);
  const [browser, setBrowser] = useState<BrowserContext | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const resolveKey = address?.base32 ?? "empty";

  useEffect(() => {
    setBrowser({
      origin: window.location.origin,
      nativeShare: typeof navigator.share === "function",
    });
  }, []);

  useEffect(() => {
    setNotice(null);
  }, [resolveKey]);

  if (selectedCell === null || address === null || browser === null) {
    return null;
  }

  const words = address.words.join(".");
  const url = cellAddressUrl(browser.origin, words);
  const cell = address.cellId;

  async function copy(value: string, message: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(message);
    } catch {
      setNotice("Could not copy.");
    }
  }

  async function nativeShare(): Promise<void> {
    try {
      await navigator.share({ title: brand.name, text: words, url });
      setNotice("Shared.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      setNotice("Could not share.");
    }
  }

  function copyLink(): void {
    void copy(url, "Link copied.");
  }

  function copyCoordinates(): void {
    void copy(coordinatesText(cellCenterFor(cell)), "Coordinates copied.");
  }

  function copyShortCode(): void {
    void copy(shortCodeFor(cell), "Short code copied.");
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <DirectionsMenu point={cellCenterFor(cell)} />
      {browser.nativeShare ? (
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="min-h-11 gap-2 px-3"
          data-testid="share-action"
          onClick={() => void nativeShare()}
        >
          <Share2 aria-hidden="true" />
          Share
        </Button>
      ) : (
        <ShareMenu url={url} words={words} onCopyLink={copyLink} />
      )}
      <SaveToggle cell={cell} onNotice={setNotice} />
      <MoreMenu
        words={words}
        qrUrl={url}
        onCopyLink={copyLink}
        onCopyCoordinates={copyCoordinates}
        onCopyShortCode={copyShortCode}
      />
      <p role="status" data-testid="action-status" className="sr-only">
        {notice}
      </p>
    </div>
  );
}
