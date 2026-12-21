// The four pebble outlines, picked steadily from a key so a product keeps its
// shape across renders and pages, while neighbours differ.
const shapes = ["pebble-a", "pebble-b", "pebble-c", "pebble-d"] as const;

export const pebbleShape = (key: string | number = 0): (typeof shapes)[number] => {
  const text = String(key);
  let sum = 0;
  for (let i = 0; i < text.length; i += 1) sum += text.charCodeAt(i);
  return shapes[sum % shapes.length];
};
