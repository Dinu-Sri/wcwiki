import { shortGuide, textAnswer } from "@/lib/llms";

export const dynamic = "force-dynamic";

export const GET = async () => textAnswer(await shortGuide());
