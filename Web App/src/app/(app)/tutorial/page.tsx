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

function StepList({ steps }: { steps: string[] }) {
  return (
    <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-muted">
      {steps.map((step) => (
        <li key={step}>{step}</li>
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
      className="mt-4 h-auto w-full rounded-2xl border border-border"
    />
  );
}

export default function TutorialPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Tutorial</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Use this guide to learn the Lattice portal: add clients, build a product catalog, assign
          products, and keep conversation history in one workspace.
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

      <Card id="getting-started" className="scroll-mt-24 space-y-3">
        <h3 className="text-base font-semibold text-foreground">Getting started</h3>
        <p className="text-sm leading-6 text-muted">
          Lattice is a private workspace for one account. After you sign in, the sidebar is the main
          way to move between Dashboard, Clients, Product Catalog, Assignments, Message Portal,
          Settings, and Tutorial.
        </p>
        <StepList
          steps={[
            "Create an account, then verify your email before opening the dashboard.",
            "Sign in with your email and password. Use Remember login session if you want to stay signed in on this device.",
            "Use the theme toggle in the upper right to switch between dark and light mode.",
            "Open the account menu in the upper right to reach Settings or log out.",
          ]}
        />
        <TutorialImage src="/tutorial/sign-in.png" alt="Lattice sign-in screen" />
      </Card>

      <Card id="dashboard" className="scroll-mt-24 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-foreground">Dashboard</h3>
          <Link href="/dashboard" className="text-sm text-accent-secondary hover:text-foreground">
            Open Dashboard
          </Link>
        </div>
        <p className="text-sm leading-6 text-muted">
          The dashboard shows live totals for clients, products, and assignments. Archived clients
          are left out of client totals. Quick actions open the clients workspace or product catalog,
          and Recent activity lists the latest changes in your workspace.
        </p>
        <StepList
          steps={[
            "Review Total Clients, Active Clients, Total Products, Total Assignments, and Active Product Assignments.",
            "Use Add Client or Add Product to jump into those sections.",
            "Scan Recent activity to confirm the latest client, catalog, and assignment updates.",
          ]}
        />
        <TutorialImage src="/tutorial/dashboard.png" alt="Lattice dashboard with sidebar navigation" />
      </Card>

      <Card id="clients" className="scroll-mt-24 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-foreground">Clients</h3>
          <Link href="/clients" className="text-sm text-accent-secondary hover:text-foreground">
            Open Clients
          </Link>
        </div>
        <p className="text-sm leading-6 text-muted">
          The Clients page is your directory. You can search by name or email, filter by status, and
          sort the list. Open a client to view their profile, notes, assigned products, product
          history, and activity.
        </p>
        <StepList
          steps={[
            "Select Add Client and enter the required first and last name. Email, phone, notes, and status are optional.",
            "Click a client row to open the profile. From there you can edit details, save notes, or assign a product.",
            "Archive a client to remove them from the current directory while keeping their history.",
            "Restore an archived client from History on the Clients page, or delete a client if you need to remove the record permanently.",
          ]}
        />
        <TutorialImage src="/tutorial/clients.png" alt="Lattice clients directory with search, filters, and client rows" />
      </Card>

      <Card id="products" className="scroll-mt-24 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-foreground">Product Catalog</h3>
          <Link href="/products" className="text-sm text-accent-secondary hover:text-foreground">
            Open Product Catalog
          </Link>
        </div>
        <p className="text-sm leading-6 text-muted">
          The catalog stores reusable product defaults. When you add a product, start with the name,
          description, category, and status, then use Add Fields for optional details such as brand,
          SKU, default dosage, and instructions.
        </p>
        <StepList
          steps={[
            "Select Add Product and enter the product name.",
            "Choose an existing category or create a new one.",
            "Use Add Fields to include only the optional details that product needs.",
            "Open a product to review it, edit catalog defaults, archive it, or delete it. Client-specific dosage is set later on the assignment.",
          ]}
        />
        <TutorialImage src="/tutorial/products.png" alt="Lattice product catalog with search, filters, and a product row" />
      </Card>

      <Card id="assignments" className="scroll-mt-24 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-foreground">Assignments</h3>
          <Link href="/assignments" className="text-sm text-accent-secondary hover:text-foreground">
            Open Assignments
          </Link>
        </div>
        <p className="text-sm leading-6 text-muted">
          Assignments connect a catalog product to a client. Custom dosage, frequency, dates, and
          instructions stay on the assignment and do not change the catalog product.
        </p>
        <StepList
          steps={[
            "Select Assign Product from the Assignments page or from a client profile.",
            "Choose the client, select a product, then review and customize the saved instructions.",
            "Open an assignment to edit those details, mark it completed, or move it to Archived Orders.",
            "Filter the assignment list by client, product, status, or start-date range when you need a narrower view.",
          ]}
        />
        <TutorialImage src="/tutorial/assignments.png" alt="Lattice assignments list with status totals and assignment rows" />
      </Card>

      <Card id="messages" className="scroll-mt-24 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-foreground">Message Portal</h3>
          <Link href="/follow-ups" className="text-sm text-accent-secondary hover:text-foreground">
            Open Message Portal
          </Link>
        </div>
        <p className="text-sm leading-6 text-muted">
          The Message Portal keeps a conversation history for each client in this workspace. Select a
          client, write an optional subject and a required message, then send it to save the record.
        </p>
        <StepList
          steps={[
            "Add a client first if the portal is empty.",
            "Search the client list, then select a client to open the conversation.",
            "Enter the message, add a subject if you want one, and select Send message.",
            "Review earlier messages and their status badges in the conversation history. Replies are nested under the message they answer.",
            "Select Reply on a message to open the composer directly underneath that message.",
            "Archive a message to hide it from the conversation, then open View archived messages from the conversation menu to review or restore it.",
            "Delete a message if you need to remove it permanently.",
          ]}
        />
        <TutorialImage src="/tutorial/messages.png" alt="Lattice Message Portal with a client conversation and message form" />
      </Card>

      <Card id="settings" className="scroll-mt-24 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-foreground">Settings and appearance</h3>
          <Link href="/settings" className="text-sm text-accent-secondary hover:text-foreground">
            Open Settings
          </Link>
        </div>
        <p className="text-sm leading-6 text-muted">
          Settings shows the account details for this workspace, including name, email, and
          verification status. Use the theme toggle in the header to switch appearance, and log out
          from Settings or the account menu when you are finished.
        </p>
        <StepList
          steps={[
            "Open Settings from the sidebar or the account menu.",
            "Confirm the name and email on the account.",
            "Use the sun or moon button in the upper right to change dark or light mode.",
            "Log out when you are done so the workspace stays private on a shared device.",
          ]}
        />
        <TutorialImage src="/tutorial/settings.png" alt="Lattice settings page with account details and the theme toggle" />
      </Card>
    </div>
  );
}
