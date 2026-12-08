declare module "mammoth/mammoth.browser" {
  const mammoth: {
    convertToHtml(
      input: { arrayBuffer: ArrayBuffer },
      options?: unknown,
    ): Promise<{ value: string; messages: unknown[] }>;
    images: {
      imgElement(
        fn: (image: { contentType: string; read(encoding: "base64"): Promise<string> }) => Promise<{ src: string }>,
      ): unknown;
    };
  };
  export default mammoth;
}
