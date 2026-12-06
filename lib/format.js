export function tk(n) {
  return "Tk " + Number(n).toLocaleString("en-IN");
}

export function cx(...args) {
  return args.filter(Boolean).join(" ");
}
