export const shirts = [
  ["yellow", "Yellow", "#ffb814"],
  ["green", "Green", "#389b65"],
] as const;
export type StarterShirt = (typeof shirts)[number][0];
export const starterShirt = (id?: StarterShirt) => shirts.find(([key]) => key === id);
