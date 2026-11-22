import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ensureDefaultSettings } from "./supabase";

export async function withApiHandler<T>(handler: () => Promise<T | Response>, init?: ResponseInit) {
  try {
    await ensureDefaultSettings();
    const result = await handler();
    if (result instanceof Response) return result;
    return NextResponse.json(result, init);
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ message: error.issues[0]?.message ?? "Dati non validi" }, { status: 400 });
    }
    return NextResponse.json({ message: error instanceof Error ? error.message : "Errore inatteso" }, { status: 400 });
  }
}
