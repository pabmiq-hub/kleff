// Keep unit tests independent of Start's RPC extraction; server handlers use explicit test doubles.
export default {
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
  test: { environment: "node", maxWorkers: 2 },
};