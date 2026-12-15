import { redirect } from "next/navigation";

// There is no separate sign-in page: signing in or switching role is in the profile menu at the bottom of the sidebar.
export default function Login() {
  redirect("/check?signin=1");
}
