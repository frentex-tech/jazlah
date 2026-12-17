export default {
  rules: {
    "declaration-no-important": true,
    "color-no-hex": true,
    "declaration-property-value-allowed-list": {
      "/^(.*color|fill|stroke|font-size|line-height|.*gap|padding.*|margin.*|border-radius)$/":
        ["0", "/^var\\(--jz-[A-Za-z0-9-]+\\)$/"],
    },
  },
};
