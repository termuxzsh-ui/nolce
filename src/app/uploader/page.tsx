import UploaderClient from "./uploader-client";

export default function UploaderPage() {
  return <UploaderClient mockMode={process.env.ETSY_MOCK_MODE === "true"} />;
}
