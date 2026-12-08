import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "../../../lib/supabase/server";

const supportedOtpTypes = new Set([
  "email",
  "email_change",
  "invite",
  "magiclink",
  "recovery",
  "signup",
]);

function authErrorRedirect(origin: string, reason?: string) {
  const destination = new URL("/", origin);
  destination.searchParams.set("auth", "error");
  if (reason === "otp_expired") destination.searchParams.set("reason", reason);
  return NextResponse.redirect(destination);
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const otpType = requestUrl.searchParams.get("type");
  const authError = requestUrl.searchParams.get("error_code") ?? requestUrl.searchParams.get("error");
  const nextPath = requestUrl.searchParams.get("next");
  const nextUrl = nextPath ? new URL(nextPath, requestUrl.origin) : null;
  const destination = nextUrl?.origin === requestUrl.origin ? nextUrl : new URL("/", requestUrl.origin);

  if (authError) return authErrorRedirect(requestUrl.origin, authError);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(destination);
    return authErrorRedirect(requestUrl.origin, error.code);
  }

  if (tokenHash && otpType && supportedOtpTypes.has(otpType)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: otpType });
    if (!error) return NextResponse.redirect(destination);
    return authErrorRedirect(requestUrl.origin, error.code);
  }

  return authErrorRedirect(requestUrl.origin);
}