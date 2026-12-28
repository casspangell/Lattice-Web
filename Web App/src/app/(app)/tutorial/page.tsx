import Image from "next/image";
import Link from "next/link";
import { Card } from "@/components/ui/Card";

const SECTIONS = [
  { id: "getting-started", label: "Getting started" },
  { id: "dashboard", label: "Dashboard" },
  { id: "clients", label: "Clients" },
  { id: "products", label: "Product Catalog" },
  { id: "assignments", label: "Assignments" },
  { id: "messages", label: "Message Portal" },
  { id: "settings", label: "Settings and appearance" },
] as const;

function StepNumber({ n }: { n: number }) {
  return (
    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#f08a24] text-[11px] font-semibold leading-none text-[#111019]">
      {n}
    </span>
  );
}

function StepList({ steps }: { steps: string[] }) {
  return (
    <ol className="mt-4 space-y-2 text-sm leading-6 text-muted">
      {steps.map((step, index) => (
        <li key={step} className="flex gap-3">
          <StepNumber n={index + 1} />
          <span>{step}</span>
        </li>
      ))}
    </ol>
  );
}

function TutorialImage({ src, alt }: { src: string; alt: string }) {
  return (
    <Image
      src={src}
      alt={alt}
      width={1280}
      height={800}
      sizes="(max-width: 1024px) 100vw, 50vw"
      className="h-auto w-full rounded-2xl border border-border"
    />
  );
}

function TutorialSection({
  id,
  title,
  href,
  hrefLabel,
  description,
  steps,
  imageSrc,
  imageAlt,
}: {
  id: string;
  title: string;
  href?: string;
  hrefLabel?: string;
  description: string;
  steps: string[];
  imageSrc: string;
  imageAlt: string;
}) {
  return (
    <Card id={id} className="scroll-mt-24 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        {href && hrefLabel ? (
          <Link href={href} className="text-sm text-accent-secondary hover:text-foreground">
            {hrefLabel}
          </Link>
        ) : null}
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <TutorialImage src={imageSrc} alt={imageAlt} />
        <div>
          <p className="text-sm leading-6 text-muted">{description}</p>
          <StepList steps={steps} />
        </div>
      </div>
    </Card>
  );
}

export default function TutorialPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Tutorial</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Use this guide to learn the Lattice portal: add clients, build a product catalog, assign
          products,
          <br />
          handle refill requests, and keep conversation history in one workspace.
        </p>
      </div>

      <Card className="space-y-3">
        <h3 className="text-base font-semibold text-foreground">On this page</h3>
        <div className="flex flex-wrap gap-2">
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-accent/50 hover:text-foreground"
            >
              {section.label}
            </a>
          ))}
        </div>
      </Card>

      <TutorialSection
        id="getting-started"
        title="Getting started"
        description="Lattice is a centralized workspace for managing clients, products, and communication in one secure platform. After you sign in, the sidebar is the main way to move between Dashboard, Clients, Product Catalog, Assignments, Message Portal, and Settings. Orange badges on Assignments and Message Portal show open refill requests and unread client messages."
        steps={[
          "Create an account with your first name, last name, email, and a password of at least 8 characters, then verify your email before opening the dashboard.",
          "Sign in with your email and password. Use Remember login session if you want to stay signed in on this device, or Forgot password if you need a reset link.",
          "Use the theme toggle in the upper right to switch between dark and light mode. This control is also available on the sign-in, register, and reset-password screens.",
          "Open the account menu in the upper right to reach Settings or log out. You can also log out from the sidebar or Settings.",
          "Save each client's email if they will use the Lattice iOS app. They can retrieve messages, send replies, and request refills with that email on file.",
        ]}
        imageSrc="/tutorial/sign-in.png"
        imageAlt="Lattice sign-in screen"
      />

      <TutorialSection
        id="dashboard"
        title="Dashboard"
        href="/dashboard"
        hrefLabel="Open Dashboard"
        description="The dashboard shows live totals for clients, products, assignments, and refill requests. Archived clients are left out of client totals. Quick actions open the clients workspace or product catalog, and Recent activity lists the latest changes in your workspace."
        steps={[
          "Review Total Clients, Active Clients, Total Products, Total Assignments, Active Product Assignments, and Refill requests.",
          "Select Refill requests to open Assignments filtered to products a client asked to refill in the iOS app.",
          "Use Add Client or Add Product to jump into those sections.",
          "Scan Recent activity to confirm the latest client, catalog, assignment, and refill updates.",
        ]}
        imageSrc="/tutorial/dashboard.png"
        imageAlt="Lattice dashboard with sidebar navigation"
      />

      <TutorialSection
        id="clients"
        title="Clients"
        href="/clients"
        hrefLabel="Open Clients"
        description="The Clients page is your directory. You can search by name or email, filter by status, and sort the list. Open a client to view their profile, notes, assigned products, product history, and activity."
        steps={[
          "Select Add Client and enter the required first and last name. Email, phone, notes, and status are optional. Add the email the client will use in the iOS app.",
          "Click a client row to open the profile. From there you can edit details, save notes, assign a product, or use View, Edit, and Mark completed on an assigned product.",
          "Open a product in History to review its dates, view the assignment, or make a completed or archived order active again.",
          "Archive a client to remove them from the current directory while keeping their history. Archived clients appear in History on the Clients page.",
          "Restore an archived client from History, or delete a client if you need to remove the record permanently. Deleting a client keeps existing assignments as historical records.",
        ]}
        imageSrc="/tutorial/clients.png"
        imageAlt="Lattice clients directory with search, filters, and client rows"
      />

      <TutorialSection
        id="products"
        title="Product Catalog"
        href="/products"
        hrefLabel="Open Product Catalog"
        description="The catalog stores reusable product defaults. When you add a product, start with the name, description, category, and status, then use Add Fields for optional details such as brand, SKU, default dosage, and instructions. Product Reordering lists refill requests from the iOS app."
        steps={[
          "Select Add Product and enter the product name.",
          "Choose an existing category or create a new one.",
          "Use Add Fields to include only the optional details that product needs.",
          "Search by name, category, brand, or SKU, then use Total Products or Active Products to filter the catalog.",
          "Select Product Reordering to review open refill requests. Open Archived orders from that view after a refill is marked as handled.",
          "Open a product to review it, edit catalog defaults, click the status badge to mark it active or inactive, archive it, restore it, or delete it. Client-specific dosage is set later on the assignment.",
        ]}
        imageSrc="/tutorial/products.png"
        imageAlt="Lattice product catalog with search, filters, and a product row"
      />

      <TutorialSection
        id="assignments"
        title="Assignments"
        href="/assignments"
        hrefLabel="Open Assignments"
        description="Assignments connect a catalog product to a client. Custom dosage, frequency, dates, and instructions stay on the assignment and do not change the catalog product. Refill requests appear on the assignment and in the sidebar badge until you mark them as handled."
        steps={[
          "Select Assign Product from the Assignments page or from a client profile.",
          "Choose the client, select a product, review the selection, then customize the saved instructions.",
          "Open an assignment to edit those details, mark it completed, or move it to Archived Orders.",
          "When a client requests a refill, open the assignment and select Mark as handled. The request then moves to Archived orders in the Product Catalog.",
          "Search by client, product, dosage, or frequency, and filter by client, product, status, refill, or start-date range when you need a narrower view.",
        ]}
        imageSrc="/tutorial/assignments.png"
        imageAlt="Lattice assignments list with status totals and assignment rows"
      />

      <TutorialSection
        id="messages"
        title="Message Portal"
        href="/follow-ups"
        hrefLabel="Open Message Portal"
        description="The Message Portal keeps a conversation history for each client in this workspace. Clients with unread messages appear first, with an orange unread count. Select a client, write an optional subject and a required message, then send it so the client can retrieve it in the iOS app."
        steps={[
          "Add a client first if the portal is empty.",
          "Search the client list, then select a client to open the conversation. Each row shows the sent-message count, and unread conversations stay at the top.",
          "Enter the message, add a subject if you want one, and select Send message.",
          "Review earlier messages and their status badges in the conversation history. Replies are nested under the message they answer, and unread threads appear first.",
          "Select Reply on a message to open the composer directly underneath that message, then send the reply or cancel.",
          "Leave the conversation to mark client messages as read. The unread badge on that client and in the sidebar updates after those messages are read.",
          "Archive a message to hide it from the conversation, then open View archived messages from the conversation menu to review or restore it.",
          "Delete a message if you need to remove it permanently. Confirm the deletion before it is removed.",
        ]}
        imageSrc="/tutorial/messages.png"
        imageAlt="Lattice Message Portal with a client conversation and message form"
      />

      <TutorialSection
        id="settings"
        title="Settings and appearance"
        href="/settings"
        hrefLabel="Open Settings"
        description="Settings shows the account details for this workspace, including first name, last name, email, and verification status. Use the theme toggle in the header to switch appearance, and log out from Settings, the sidebar, or the account menu when you are finished."
        steps={[
          "Open Settings from the sidebar or the account menu.",
          "Confirm the first name, last name, email, and verification status on the account.",
          "Use the sun or moon button in the upper right to change dark or light mode.",
          "Log out when you are done so the workspace stays private on a shared device.",
        ]}
        imageSrc="/tutorial/settings.png"
        imageAlt="Lattice settings page with account details and the theme toggle"
      />
    </div>
  );
}
