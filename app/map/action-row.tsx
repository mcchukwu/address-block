import { useEffect, useState } from "react";
import { Share2 } from "lucide-react";
import { cellCenterFor, type CellId } from "#spec/grid";
import {
  track,
  type MeasurementSurface,
} from "../measurement/measurement";
import { useAppStore } from "../store";
import { ActionButton } from "./action-button";
import { addressFor } from "./cell-address";
import { DirectionsMenu } from "./directions-menu";
import { MoreMenu } from "./more-menu";
import { SaveToggle } from "./save-toggle";
import { ShareMenu } from "./share-menu";
import {
  buildShareMessage,
  canonicalAddressUrl,
  coordinatesText,
  shortCodeFor,
} from "./share-links";

type CopySurface = Extract<
  MeasurementSurface,
  "link" | "coordinates" | "short_code"
>;

interface ActionRowProps {
  selectedCell: CellId | null;
}

interface BrowserContext {
  nativeShare: boolean;
}

export function ActionRow({ selectedCell }: ActionRowProps) {
  const address = addressFor(selectedCell);
  const [browser, setBrowser] = useState<BrowserContext | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const resolveKey = address?.base32 ?? "empty";

  useEffect(() => {
    setBrowser({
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
  const url = canonicalAddressUrl(words);
  const message = buildShareMessage(words, url);
  const cell = address.cellId;

  async function copy(
    value: string,
    message: string,
    surface: CopySurface,
  ): Promise<void> {
    useAppStore.getState().dismissFirstRun();
    try {
      await navigator.clipboard.writeText(value);
      track("copied", surface);
      setNotice(message);
    } catch {
      setNotice("Could not copy.");
    }
  }

  async function nativeShare(): Promise<void> {
    try {
      await navigator.share({ text: message.text, url: message.url });
      track("shared", "native");
      setNotice("Shared.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      setNotice("Could not share.");
    }
  }

  function copyLink(): void {
    void copy(url, "Link copied.", "link");
  }

  function copyCoordinates(): void {
    void copy(
      coordinatesText(cellCenterFor(cell)),
      "Coordinates copied.",
      "coordinates",
    );
  }

  function copyShortCode(): void {
    void copy(shortCodeFor(cell), "Short code copied.", "short_code");
  }

  return (
    <>
      <DirectionsMenu point={cellCenterFor(cell)} />
      {browser.nativeShare ? (
        <ActionButton
          icon={<Share2 aria-hidden="true" />}
          label="Share"
          data-testid="share-action"
          onClick={() => void nativeShare()}
        />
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
    </>
  );
}
