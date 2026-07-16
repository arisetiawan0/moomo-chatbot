import { ChatContainer } from "@/components/ChatContainer";

interface HomeProps {
  searchParams: Promise<{ embed?: string }>;
}

export default async function Home({ searchParams }: HomeProps) {
  const { embed } = await searchParams;

  return <ChatContainer embedded={embed === "1"} />;
}
