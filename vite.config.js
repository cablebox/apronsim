export default {
  server: {
    watch: { ignored: ["**/scratch/**"] },
    fs: {
      deny: [
        "**/.git/**",
        "**/scratch/**",
        "**/.env*",
        "**/*.{crt,pem}",
        "**/shared/**",
      ],
    },
  },
};
