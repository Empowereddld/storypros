export const shirts = [
  ["star", "Gold star", "#ffb814"],
  ["ocean", "Stripes", "#147675"],
  ["berry", "Heart", "#fa5165"],
  ["violet", "Purple star", "#8246cf"],
] as const;
export type StarterShirt = (typeof shirts)[number][0];
export const starterShirt = (id?: StarterShirt) => shirts.find(([key]) => key === id);
