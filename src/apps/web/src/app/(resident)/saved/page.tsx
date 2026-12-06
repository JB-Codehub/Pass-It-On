import Marketplace from "../marketplace/[[...section]]/page";

export default function SavedPage() {
  return <Marketplace params={Promise.resolve({ section: ["saved"] })} />;
}
