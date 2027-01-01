export function uniqueName(name, used, reserved = new Set()) {
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : '';

  let candidate = name;
  let n = 2;

  while (used.has(candidate)) {
    candidate = `${base}-${n++}${ext}`;
    while (reserved.has(candidate)) {
      candidate = `${base}-${n++}${ext}`;
    }
  }

  used.add(candidate);
  return candidate;
}
