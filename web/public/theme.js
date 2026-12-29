const preference = localStorage.theme || "system";
document.documentElement.classList.toggle(
  "dark",
  preference === "dark" ||
    (preference === "system" &&
      matchMedia("(prefers-color-scheme: dark)").matches),
);
