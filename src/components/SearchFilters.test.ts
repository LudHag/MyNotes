import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { reactive } from "vue";
import SearchFilters, { type SearchFormState } from "./SearchFilters.vue";

const form: SearchFormState = {
  term: "",
  contentType: "PODCASTEPISODE",
  matchBy: "MOST_TERMS",
  sortBy: "EXACTNESS",
  language: "",
  genre: "",
  publishedRange: "ALL_TIME",
  publishedFrom: "",
  publishedTo: "",
  durationMinMinutes: "",
  durationMaxMinutes: "",
  minPopularity: "",
  hideSeenShows: false,
  isSafeMode: false,
};

describe("SearchFilters language", () => {
  it("offers any, English and Swedish, with any selected", () => {
    const wrapper = mount(SearchFilters, {
      props: { modelValue: reactive({ ...form }) },
    });
    const select = wrapper.find<HTMLSelectElement>(
      'select:has(option[value="SWEDISH"])',
    );

    expect(select.findAll("option").map((o) => o.element.value)).toEqual([
      "",
      "ENGLISH",
      "SWEDISH",
    ]);
    expect(select.element.value).toBe("");
  });
});

describe("SearchFilters genre", () => {
  it("selects a genre by its Taddy enum value, with any selected by default", async () => {
    const model = reactive({ ...form });
    const wrapper = mount(SearchFilters, { props: { modelValue: model } });
    const select = wrapper.find<HTMLSelectElement>("select:has(optgroup)");
    expect(select.element.value).toBe("");

    await select.setValue("PODCASTSERIES_NEWS");

    expect(model.genre).toBe("PODCASTSERIES_NEWS");
  });
});

describe("SearchFilters published range", () => {
  it("shows date inputs only when custom dates is selected", async () => {
    const wrapper = mount(SearchFilters, {
      props: { modelValue: reactive({ ...form }) },
    });
    expect(wrapper.findAll('input[type="date"]')).toHaveLength(0);

    await wrapper.find('input[value="CUSTOM"]').setValue();

    expect(wrapper.findAll('input[type="date"]')).toHaveLength(2);
  });
});
