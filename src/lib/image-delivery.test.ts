import { describe, expect, it } from "vitest";
import { getMeetupImageUrl } from "./image-delivery";

describe("getMeetupImageUrl", () => {
  it("convierte highres_ en una variante pequeña", () => {
    expect(
      getMeetupImageUrl("https://secure.meetupstatic.com/photos/event/e/6/7/f/highres_537299007.jpeg"),
    ).toBe("https://secure.meetupstatic.com/photos/event/e/6/7/f/600_537299007.webp");
  });
  it("deja pasar lo que no es Meetup", () => {
    expect(getMeetupImageUrl("https://example.com/a.jpg")).toBeNull();
    expect(getMeetupImageUrl(null)).toBeNull();
  });
});
