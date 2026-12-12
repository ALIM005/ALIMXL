import type { Metadata } from "next";
import EnglishChat from "../../components/EnglishChat";

export const metadata: Metadata = {
  title: "Business English | ALIMXL",
  description: "Practise business English for owners, staff, customers and suppliers. Use Bangla, English or Arabic.",
};

export default function BusinessEnglishPage() {
  return <EnglishChat />;
}
