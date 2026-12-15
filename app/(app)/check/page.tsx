import Art from "@/app/art";
import Upload from "@/app/upload";
import SampleBills from "./sample-bills";

export const metadata = { title: "Check a bill · AushadhiLens" };

// The bill checker: a paper bill read by Gemini and checked by the rules. On the desk it is the "paper reader" for
// purchases that arrive as scanned bills.
export default function Check() {
  return (
    <>
      <div className="dx-introart">
        <p className="dx-lede">
          Photograph or upload a supplier bill. Each line is read, matched to the HIB 2081 price list and checked against the
          recall list and the purchase rules. A flag is a reason to check, not proof of wrongdoing.
        </p>
        <Art name="scan" size={150} className="dx-art" />
      </div>
      <Upload />
      <SampleBills />
    </>
  );
}
