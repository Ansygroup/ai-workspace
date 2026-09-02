import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServer } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";

export async function POST(req: NextRequest) {
  const supabase = await getSupabaseServer();
  if (!supabase) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", req.url), { status: 303 });

  // Accept optional form-encoded name (so the form action can be a plain <form>)
  const ct = req.headers.get("content-type") || "";
  let name = "Untitled workspace";
  if (ct.includes("application/x-www-form-urlencoded")) {
    const form = await req.formData();
    name = (form.get("name") as string) || name;
  } else {
    const body = await req.json().catch(() => ({}));
    name = body.name || name;
  }

  const { data, error } = await supabase
    .from("workspaces")
    .insert({ owner_id: user.id, name, description: null })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.redirect(new URL(`/app/workspace/${data.id}`, req.url), { status: 303 });
}
