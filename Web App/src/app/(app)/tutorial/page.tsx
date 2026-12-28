import Link from "next/link";
import { Card } from "@/components/ui/Card";

const SECTIONS = [
  { id: "getting-started", label: "Getting started" },
  { id: "workspace", label: "Workspace" },
  { id: "dashboard", label: "Dashboard" },
  { id: "clients", label: "Clients" },
  { id: "client-profile", label: "Client profile" },
  { id: "products", label: "Product Catalog" },
  { id: "product-details", label: "Product details" },
  { id: "assignments", label: "Assignments" },
  { id: "assignment-details", label: "Assignment details" },
  { id: "messages", label: "Message Portal" },
  { id: "ios-clients", label: "iOS app" },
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
        <li key={`${index}-${step}`} className="flex gap-3">
          <StepNumber n={index + 1} />
          <span>{step}</span>
        </li>
      ))}
    </ol>
  );
}

function DetailList({ items }: { items: string[] }) {
  return (
    <ul className="mt-4 space-y-2 text-sm leading-6 text-muted">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-secondary" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function TutorialVideo({
  src,
  poster,
  label,
}: {
  src: string;
  poster: string;
  label: string;
}) {
  return (
    <video
      className="h-auto w-full rounded-2xl border border-border bg-background"
      controls
      playsInline
      preload="metadata"
      poster={poster}
      aria-label={label}
    >
      <source src={src} type="video/mp4" />
    </video>
  );
}

function TutorialSection({
  id,
  title,
  href,
  hrefLabel,
  description,
  steps,
  details,
  videoSrc,
  videoPoster,
  videoLabel,
}: {
  id: string;
  title: string;
  href?: string;
  hrefLabel?: string;
  description: string;
  steps: string[];
  details?: string[];
  videoSrc: string;
  videoPoster: string;
  videoLabel: string;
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
        <TutorialVideo src={videoSrc} poster={videoPoster} label={videoLabel} />
        <div>
          <p className="text-sm leading-6 text-muted">{description}</p>
          <StepList steps={steps} />
          {details && details.length > 0 ? <DetailList items={details} /> : null}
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
          Use this guide to learn every part of the Lattice portal: accounts, clients, the product
          catalog, assignments, refill requests, the Message Portal, and the Lattice iOS app. Each
          section includes a short walkthrough video.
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
        description="Lattice is a private workspace for managing clients, catalog products, assignments, refill requests, and client messages. Create an account, verify your email, then sign in to open the dashboard."
        steps={[
          "Select Create one on the sign-in screen. Enter your first name, last name, email, a password of at least 8 characters, and the same password again to confirm it.",
          "Open the verification email and follow the link. On the verify-email screen, select I have verified my email. Use Resend verification email if the message is missing, or Use a different account to return to sign-in.",
          "Sign in with your email and password. Leave Remember login session checked to stay signed in on this device.",
          "Select Forgot password if you need a reset link. Enter the account email, then use the link in that message to choose a new password.",
          "Use the sun or moon button in the upper right to switch dark and light mode. This control is available on the sign-in, register, reset-password, and verify-email screens.",
        ]}
        details={[
          "The dashboard stays locked until the account email is verified.",
          "Each signed-in account has its own workspace. Clients, products, assignments, and messages stay in that workspace.",
        ]}
        videoSrc="/tutorial/videos/getting-started.mp4"
        videoPoster="/tutorial/videos/getting-started.jpg"
        videoLabel="Getting started walkthrough"
      />

      <TutorialSection
        id="workspace"
        title="Workspace"
        href="/dashboard"
        hrefLabel="Open Dashboard"
        description="After you sign in, the sidebar is the main way to move through Lattice. The header shows a greeting, today's date, the theme toggle, and the account menu."
        steps={[
          "Use the sidebar to open Dashboard, Clients, Product Catalog, Assignments, Message Portal, Settings, or Tutorial.",
          "On a smaller screen, select the menu button in the header to open the sidebar, then choose a page.",
          "Watch the orange badges. Assignments shows open refill requests. Message Portal shows unread client messages.",
          "Open the account menu in the upper right to reach Settings or log out.",
          "Log out from the account menu, the sidebar, or Settings when you are finished, especially on a shared device.",
        ]}
        details={[
          "The sidebar also shows your name, email, and initials.",
          "The theme toggle in the header switches dark and light mode for the signed-in workspace.",
        ]}
        videoSrc="/tutorial/videos/workspace.mp4"
        videoPoster="/tutorial/videos/workspace.jpg"
        videoLabel="Workspace navigation walkthrough"
      />

      <TutorialSection
        id="dashboard"
        title="Dashboard"
        href="/dashboard"
        hrefLabel="Open Dashboard"
        description="The dashboard shows live totals for the current workspace. Client totals count current clients. Quick actions open the clients workspace or product catalog, and Recent activity lists the latest changes."
        steps={[
          "Review Total Clients, Active Clients, Total Products, Total Assignments, Active Product Assignments, and Refill requests.",
          "Select Refill requests to open Assignments filtered to products a client asked to refill in the iOS app.",
          "Use Add Client or Add Product to jump into those sections.",
          "Scan Recent activity to confirm the latest client, catalog, assignment, and refill updates. The list shows the newest items first and scrolls when there are more than three.",
        ]}
        details={[
          "If the dashboard cannot load, select Try again to reload the totals and activity.",
          "Activity includes account creation, client and product changes, assignments, completed or archived orders, and handled refill requests.",
        ]}
        videoSrc="/tutorial/videos/dashboard.mp4"
        videoPoster="/tutorial/videos/dashboard.jpg"
        videoLabel="Dashboard walkthrough"
      />

      <TutorialSection
        id="clients"
        title="Clients"
        href="/clients"
        hrefLabel="Open Clients"
        description="The Clients page is your directory. Search by name or email, filter by status, and sort the list. Total Clients and Active Clients sit above the directory. Archived clients stay in History so their profiles and product records remain available."
        steps={[
          "Select Add Client and enter the required first and last name. Email, phone, notes, and status are optional. Save the email the client will use in the iOS app.",
          "Set status to Active or Inactive when you add or edit a client.",
          "Search by name or email, filter by All current, Active, Inactive, or Archived, and sort by Name A-Z, Name Z-A, Newest first, or Oldest first.",
          "Click a client row to open the profile, or open the actions menu to View, Edit, Archive, Restore, or Delete.",
          "Archive a client to move them out of the current directory while keeping their history. Restore an archived client from History or from the Archived status filter.",
          "Delete a client if you need to remove the record permanently. Confirm the deletion. Existing assignments stay as historical records.",
        ]}
        details={[
          "All current shows active and inactive clients. History below the directory lists archived clients unless you are already viewing the Archived filter.",
          "Search also applies to History, so you can find an archived client by name or email.",
        ]}
        videoSrc="/tutorial/videos/clients.mp4"
        videoPoster="/tutorial/videos/clients.jpg"
        videoLabel="Clients directory walkthrough"
      />

      <TutorialSection
        id="client-profile"
        title="Client profile"
        href="/clients"
        hrefLabel="Open Clients"
        description="A client profile shows personal information, notes, assigned products, product history, and activity for that person. Use it to keep the record current and to manage the products assigned to that client."
        steps={[
          "Review name, status, email, phone, date added, and last updated.",
          "Update General notes and select Save notes.",
          "Select Assign Product to start an assignment for this client. Archived clients can be restored first if you need to assign a new product.",
          "Use Edit to change details, Archive to move the client to History, Restore to return an archived client, or Delete to remove the record permanently.",
          "On an assigned product, select View to open the assignment, Edit to change it, Archive to move an active assignment to Archived Orders, or Activate to restore an archived assignment.",
          "Open a product in History to review its dates, view the assignment, or select Activate to restore a completed or archived order. Confirm if that product already has another active assignment.",
        ]}
        details={[
          "Assigned products with a refill request appear first and show the refill badge.",
          "Activity lists creation and update events for this client.",
          "Back to clients returns you to the directory.",
        ]}
        videoSrc="/tutorial/videos/client-profile.mp4"
        videoPoster="/tutorial/videos/client-profile.jpg"
        videoLabel="Client profile walkthrough"
      />

      <TutorialSection
        id="products"
        title="Product Catalog"
        href="/products"
        hrefLabel="Open Product Catalog"
        description="The catalog stores reusable product defaults. Start with the name, description, category, and status, then use Add Fields for optional details. Total Products, Active Products, and Product Reordering filter the catalog view."
        steps={[
          "Select Add Product and enter the product name. Description, category, and status are optional. Status can be Active or Inactive.",
          "Choose an existing category, or select New category, enter a name, and add it for this product and future catalog items.",
          "Select Add Fields and choose only the optional details this product needs: brand, ingredients, image URL, SKU, instructions, default dosage, dosage unit, frequency, recommended time, duration, additional instructions, storage, warnings, notes, or website URL.",
          "Remove a field with the X on that field. If the field has a saved value, confirm that you want to remove the field and its value.",
          "Search by name, category, brand, or SKU. Filter by All current, Active, Inactive, or Archived, and sort by name or date added.",
          "Select Total Products to show the current catalog, Active Products to show active items, or Product Reordering to review open refill requests from the iOS app.",
          "From Product Reordering, open Archived orders after a refill is marked as handled. Open orders returns you to the current refill list.",
        ]}
        details={[
          "A valid product image URL shows a preview on the form and on the product page.",
          "Image and website URLs must start with http:// or https://.",
          "Use the actions menu on a catalog row to View, Edit, Archive, Restore, or Delete a product.",
          "Deleting a product keeps existing assignments, which continue to use their saved product snapshot.",
        ]}
        videoSrc="/tutorial/videos/products.mp4"
        videoPoster="/tutorial/videos/products.jpg"
        videoLabel="Product Catalog walkthrough"
      />

      <TutorialSection
        id="product-details"
        title="Product details"
        href="/products"
        hrefLabel="Open Product Catalog"
        description="Open a product to review its catalog defaults. Client-specific instructions are set later on the assignment. Existing assignments keep the snapshot saved when the product was assigned."
        steps={[
          "Review the name, category, description, date added, last updated, and any optional fields you added.",
          "Select Edit to restore, add, or remove optional fields and update catalog defaults.",
          "Click the status badge to mark a current product active or inactive.",
          "Select Archive to remove the product from the current catalog while keeping its information, or Restore to return an archived product.",
          "Select Delete if you need to remove the catalog record permanently. Confirm the deletion.",
        ]}
        details={[
          "Usage information on the product page is the catalog default. Future assignments can use different instructions.",
          "Back to catalog returns you to the Product Catalog.",
        ]}
        videoSrc="/tutorial/videos/product-details.mp4"
        videoPoster="/tutorial/videos/product-details.jpg"
        videoLabel="Product details walkthrough"
      />

      <TutorialSection
        id="assignments"
        title="Assignments"
        href="/assignments"
        hrefLabel="Open Assignments"
        description="Assignments connect a catalog product to a client. Catalog defaults are copied onto the assignment, and later edits stay on that assignment. Refill requests appear on the assignment, in Product Reordering, and in the sidebar badge until you mark them as handled."
        steps={[
          "Select Assign Product from the Assignments page or from a client profile.",
          "Choose the client if needed, select a product, then select Review selection. Remove the product if you need to start over, or go back to change the selection.",
          "Select Customize assignments. Review and edit dosage, dosage unit, frequency, recommended time, duration, start date, end date, instructions, additional instructions, notes, and any extra catalog fields copied onto the assignment.",
          "Select Save assignments. Confirm if the client already has an active assignment for that product, or if the client or product is archived.",
          "Search by client, product, dosage, or frequency. Filter by client, product, status, refill requested, or start-date range.",
          "Review Total Assignments, Active Assignments, Completed Assignments, and Archived Orders. Click a row to open the assignment.",
        ]}
        details={[
          "Assignments with a refill request stay at the top of the list and show the refill badge.",
          "If the end of a date range is before the start, the list stays empty until you correct the dates.",
          "On a smaller screen, each assignment appears as a card with the product, client, status, and refill badge.",
        ]}
        videoSrc="/tutorial/videos/assignments.mp4"
        videoPoster="/tutorial/videos/assignments.jpg"
        videoLabel="Assignments walkthrough"
      />

      <TutorialSection
        id="assignment-details"
        title="Assignment details"
        href="/assignments"
        hrefLabel="Open Assignments"
        description="An assignment page shows the saved product snapshot, dosage details, instructions, refill status, and history for that client order."
        steps={[
          "Review dosage, frequency, recommended time, duration, start date, end date, instructions, and any extra fields copied from the catalog.",
          "Select Edit assignment to change dosage, dosage unit, frequency, recommended time, duration, start date, end date, instructions, additional instructions, notes, extra fields, and status. Choose Active or Archived Orders, then Save changes. Select Cancel edit to leave without saving.",
          "Select Archive on an active assignment to move it to Archived Orders. On an archived assignment, select Activate to make it active again. Confirm if that product already has another active assignment.",
          "When a client requests a refill, review the refill banner and select Mark as handled. The request then moves to Archived orders in the Product Catalog.",
          "Scroll Assignment history to see created, updated, completed, archived, and field-change events, including previous and new values.",
        ]}
        details={[
          "If the original client or catalog product is no longer available, the assignment history and saved snapshot stay on this page.",
          "After a refill is handled, the page notes that the order is in the archived orders list and links to that view.",
          "Back to assignments returns you to the Assignments list.",
        ]}
        videoSrc="/tutorial/videos/assignment-details.mp4"
        videoPoster="/tutorial/videos/assignment-details.jpg"
        videoLabel="Assignment details walkthrough"
      />

      <TutorialSection
        id="messages"
        title="Message Portal"
        href="/follow-ups"
        hrefLabel="Open Message Portal"
        description="The Message Portal keeps a conversation history for each client in this workspace. Clients with unread messages appear first, with an orange unread count. Select a client, write an optional subject and a required message, then send it so the client can retrieve it in the iOS app."
        steps={[
          "Add a client first if the portal is empty.",
          "Search the client list by name, then select a client to open the conversation. Each row shows the sent-message count, and unread conversations stay at the top.",
          "Enter the message, add a subject if you want one, and select Send message.",
          "Review earlier messages and their status badges in the conversation history. Replies are nested under the message they answer, and unread threads appear first.",
          "Select Reply on a message to open the composer directly underneath that message, then send the reply or cancel.",
          "Select Expand or Minimize on a thread to show or hide its responses. A minimized thread with unread replies shows an orange unread count.",
          "Select Mark as read on an unread client message. The status changes to Read, and the unread badge on that client and in the sidebar updates.",
          "Use Current or Archived at the top of the conversation to switch between current messages and archived ones.",
          "Select all messages, or select individual messages, then archive, restore, delete, mark as read, or mark as unread.",
          "Archive a message to hide it from Current, then restore it from Archived.",
          "Delete a message if you need to remove it permanently. Deleting the top message deletes every message in that thread. Confirm the deletion before it is removed.",
        ]}
        details={[
          "Archived clients still appear in the portal when they already have a conversation.",
          "The conversation header notes whether the client account is linked or can retrieve messages with the email on file.",
          "A New reply badge appears when a client has sent an unread reply in that thread.",
          "Mark as read and Mark as unread apply to client messages. Select at least one eligible client message before using those bulk actions.",
          "The composer is available in Current. Switch back from Archived to send a new message or reply.",
        ]}
        videoSrc="/tutorial/videos/messages.mp4"
        videoPoster="/tutorial/videos/messages.jpg"
        videoLabel="Message Portal walkthrough"
      />

      <TutorialSection
        id="ios-clients"
        title="Lattice iOS app"
        href="/clients"
        hrefLabel="Open Clients"
        description="Clients use the Lattice iOS app with the email saved on their client record. After that account is linked, they can retrieve messages, send replies, and request refills for assigned products."
        steps={[
          "Save the client's email on the client profile before they sign in to the iOS app.",
          "Send messages from the Message Portal. The client can retrieve those messages in the iOS app with the email on file.",
          "When the client account is linked, the Message Portal notes that the client can retrieve messages in the iOS app.",
          "When a client requests a refill in the iOS app, the assignment shows a refill badge, Assignments and the sidebar update, and Product Reordering lists the request.",
          "Mark the refill as handled after you complete it. The client can request another refill later.",
        ]}
        details={[
          "Assigning a product can notify the client's registered iOS device. The notification is generic and omits product details.",
          "A new portal message can also notify the client's registered iOS device.",
        ]}
        videoSrc="/tutorial/videos/ios-clients.mp4"
        videoPoster="/tutorial/videos/ios-clients.jpg"
        videoLabel="Lattice iOS app walkthrough"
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
        videoSrc="/tutorial/videos/settings.mp4"
        videoPoster="/tutorial/videos/settings.jpg"
        videoLabel="Settings and appearance walkthrough"
      />
    </div>
  );
}
