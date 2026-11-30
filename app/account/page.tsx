import Link from "next/link";
import { redirect } from "next/navigation";
import SignOutButton from "@/components/sign-out-button";
import { createClient } from "@/lib/supabase/server";

export default async function AccountPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) redirect("/login");

  const userId = data.claims.sub;
  const email = typeof data.claims.email === "string" ? data.claims.email : "Signed-in user";
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", userId)
    .maybeSingle();

  return (
    <main className="account-shell">
      <header className="meeting-top">
        <Link className="brand" href="/"><span className="brand-mark">M</span> meet<span className="brand-x">X</span></Link>
        <span className="room-pill">ACCOUNT</span>
      </header>
      <section className="account-card">
        <p className="eyebrow">MEETX WORKSPACE</p>
        <h1>You're signed in.</h1>
        <p className="meeting-copy">Your MeetX account is connected. You can now create or join protected meeting rooms.</p>
        <div className="account-meta"><strong>{profile?.full_name || "MeetX member"}</strong>{email}</div>
        <div className="account-actions">
          <Link href="/">Go to home</Link>
          <SignOutButton />
        </div>
      </section>
    </main>
  );
}
