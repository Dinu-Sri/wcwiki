import { fullGuide, textAnswer } from "@/lib/llms";

export const dynamic = "force-dynamic";

export const GET = async () => textAnswer(await fullGuide());
