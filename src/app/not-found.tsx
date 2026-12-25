import Link from "next/link";
import { Building2, Home, PhoneCall } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ANTI_RAGGING_HELPLINE } from "@/lib/constants";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy text-white shadow-md dark:bg-orange-accent">
        <Building2 className="h-8 w-8" aria-hidden="true" />
      </div>
      <p className="mt-6 text-sm font-bold uppercase tracking-widest text-orange-accent">
        Error 404
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        Page not found
      </h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        The hostel portal page or complaint ticket you are looking for does not
        exist or you may not have permission to view it.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button asChild>
          <Link href="/">
            <Home className="h-4 w-4" aria-hidden="true" />
            Return Home
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/emergency">
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            Emergency ({ANTI_RAGGING_HELPLINE})
          </Link>
        </Button>
      </div>
    </div>
  );
}
