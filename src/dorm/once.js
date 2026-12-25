export const once = (make) => {
  let value
  return () => (value ??= make())
}
