import { MANAGERS } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { listServices } from "@/lib/data/business";
import { Card, PageHeader } from "@/components/ui";
import { adminContext } from "../context";
import { CopyBlock } from "./CopyBlock";

export const metadata = { title: "Website widget" };

export default async function EmbedPage() {
  const { business } = await adminContext(MANAGERS);
  const base = env().APP_URL.replace(/\/$/, "");
  const slug = business.slug;
  const services = await listServices(business.id, { activeOnly: true });
  const color = (business.branding?.primaryColor ?? "#18181b").replace("#", "");

  const snippets = [
    { title: "Inline widget", description: "The full booking flow inside your page. Height adjusts automatically.",
      code: `<script src="${base}/widget.js" data-business-id="${slug}" async></script>` },
    { title: "Floating “Book now” button", description: "A button in the corner that opens the booking flow in a popup.",
      code: `<script src="${base}/widget.js" data-business-id="${slug}" data-mode="button" data-label="Book now" data-primary="${color}" async></script>` },
    { title: "Your own buttons or links", description: "Any element with data-booking-open opens the popup. Add data-service to preselect a service.",
      code: `<script src="${base}/widget.js" data-business-id="${slug}" data-mode="modal" async></script>\n\n<a href="#" data-booking-open="${slug}">Book an appointment</a>${services[0] ? `\n<button data-booking-open="${slug}" data-service="${services[0].id}">Book ${services[0].name}</button>` : ""}` },
    { title: "Plain iframe", description: "For site builders that don't allow scripts (fixed height).",
      code: `<iframe src="${base}/embed/${slug}?layout=compact" title="Online booking" style="width:100%;height:760px;border:0" allow="payment"></iframe>` },
    { title: "React / Next.js", description: "Copy integrations/react/BookingWidget.tsx from this project into your site.",
      code: `import { BookingWidget } from "./BookingWidget";\n\n<BookingWidget baseUrl="${base}" businessId="${slug}" />\n<BookingWidget baseUrl="${base}" businessId="${slug}" mode="button" label="Book now" />` },
    { title: "Direct link", description: "Share on social media, Google Business Profile or in emails.", code: `${base}/b/${slug}` },
  ];

  return (
    <>
      <PageHeader title="Website widget" description="Add online booking to any website. Embed codes only contain your public business name — never keys or passwords." />
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          {snippets.map((s) => (
            <Card key={s.title} title={s.title} description={s.description}><CopyBlock code={s.code} /></Card>
          ))}
          <Card title="Customise">
            <p className="text-sm text-zinc-600">Add these attributes to the script tag or container to override your branding per website:
              {" "}<code className="rounded bg-zinc-100 px-1">data-primary</code>, <code className="rounded bg-zinc-100 px-1">data-secondary</code>, <code className="rounded bg-zinc-100 px-1">data-radius</code>, <code className="rounded bg-zinc-100 px-1">data-font</code>, <code className="rounded bg-zinc-100 px-1">data-layout=&quot;full&quot;</code>, <code className="rounded bg-zinc-100 px-1">data-service</code>, <code className="rounded bg-zinc-100 px-1">data-target=&quot;#element&quot;</code>.
            </p>
          </Card>
        </div>
        <Card title="Live preview" description="Exactly what your visitors see. Bookings made here are real.">
          <iframe title="Widget preview" src={`/embed/${slug}?layout=compact`} className="h-[760px] w-full rounded-lg ring-1 ring-zinc-200" />
        </Card>
      </div>
    </>
  );
}
