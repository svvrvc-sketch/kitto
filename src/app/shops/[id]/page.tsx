import { Shops } from "@/components/Shops";
export default function Shop({ params }: { params: { id: string } }) {
  return <Shops id={params.id} />;
}
