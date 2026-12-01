import vectors from "../../spec/vectors-2.json";
import { brand } from "../brand";
import { addressImageResponse } from "./og-image";
import { addressImagePath } from "./og-image-path";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function requestFor(code: string): Request {
  return new Request(`https://${brand.domain}${addressImagePath(code)}`);
}

describe("address og image", () => {
  it.each(vectors.vectors)(
    "returns a PNG for the $label vector",
    async ({ words }) => {
      const response = await addressImageResponse(requestFor(words.join(".")));
      const bytes = new Uint8Array(await response.arrayBuffer());

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("image/png");
      expect([...bytes.slice(0, PNG_SIGNATURE.length)]).toEqual(PNG_SIGNATURE);
    },
  );

  it("caches an address image immutably", async () => {
    const response = await addressImageResponse(
      requestFor(vectors.vectors[0].words.join(".")),
    );

    expect(response.headers.get("cache-control")).toBe(
      "public, max-age=31536000, immutable",
    );
  });

  it("serves the same address from its short code", async () => {
    const { base32, words } = vectors.vectors[0];

    const byWords = await addressImageResponse(
      requestFor(words.join(".")),
    );
    const byCode = await addressImageResponse(requestFor(base32));

    expect(byWords.status).toBe(200);
    expect(byCode.status).toBe(200);
    expect(byCode.headers.get("content-type")).toContain("image/png");
  });

  it("returns 404 when the path does not name an address", async () => {
    const response = await addressImageResponse(requestFor("not-a-code"));

    expect(response.status).toBe(404);
    expect(response.headers.get("cache-control")).toBeNull();
  });

  it("only answers the image path", async () => {
    const response = await addressImageResponse(
      new Request(`https://${brand.domain}/${vectors.vectors[0].base32}`),
    );

    expect(response.status).toBe(404);
  });
});
