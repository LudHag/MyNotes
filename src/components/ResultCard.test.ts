import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import ResultCard from "./ResultCard.vue";

const series = { uuid: "show-1", name: "Show", description: "A description" };

// jsdom has no layout, so fake the heights and report a resize as soon as we observe.
async function mountWithHeights(scrollHeight: number, clientHeight: number) {
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(
    scrollHeight,
  );
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(
    clientHeight,
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      private callback: () => void;
      constructor(callback: () => void) {
        this.callback = callback;
      }
      observe() {
        this.callback();
      }
      disconnect() {}
    },
  );
  const wrapper = mount(ResultCard, { props: { series } });
  await flushPromises();
  return wrapper;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("ResultCard header", () => {
  it("shows the latest episode date, popularity and genres of a podcast", () => {
    const published = 1_790_000_000;
    const wrapper = mount(ResultCard, {
      props: {
        series: {
          ...series,
          popularityRank: "TOP_1000",
          genres: [
            "PODCASTSERIES_TV_AND_FILM",
            "PODCASTSERIES_FICTION_DRAMA",
            "UNKNOWN",
          ],
          episodes: [{ datePublished: published }],
        },
      },
    });
    const date = new Date(published * 1000).toLocaleDateString();

    expect(wrapper.find("header").text()).toContain(
      `Latest episode ${date} · Top 1000`,
    );
    expect(wrapper.find(".genres").text()).toBe("TV and Film, Drama");
  });

  it("leaves out missing details without a stray separator", () => {
    const wrapper = mount(ResultCard, {
      props: { series: { ...series, popularityRank: "TOP_1000" } },
    });

    expect(wrapper.find("header .meta").text()).toBe("Top 1000");
    expect(wrapper.find(".genres").exists()).toBe(false);
  });
});

describe("ResultCard description", () => {
  it("toggles a long description between clamped and full", async () => {
    const wrapper = await mountWithHeights(200, 100);
    const description = wrapper.find(".description");
    const toggle = wrapper.find(".description-toggle");
    expect(description.classes()).toContain("clamped");
    expect(toggle.text()).toBe("Show all");

    await toggle.trigger("click");
    expect(description.classes()).not.toContain("clamped");
    expect(toggle.text()).toBe("Show less");

    await toggle.trigger("click");
    expect(description.classes()).toContain("clamped");
    expect(toggle.text()).toBe("Show all");
  });

  it("has no toggle when the description fits", async () => {
    const wrapper = await mountWithHeights(100, 100);

    expect(wrapper.find(".description-toggle").exists()).toBe(false);
  });
});
