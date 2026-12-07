# Connecting Gmail

How to connect one or more Gmail accounts to Olympian, and what to know when it goes wrong. It is written for the person doing the setup and for an agent guiding them through it.

Olympian reads and drafts mail through Google's own Gmail service, the MCP server at `https://gmailmcp.googleapis.com/mcp/v1`. Google does not register an assistant by itself, so the person makes a sign-in client in Google Cloud Console once and gives Olympian its ID and secret. Google Calendar (`https://calendarmcp.googleapis.com/mcp/v1`) works the same way and can share the client.

## Choose a route first

There are two ways to make the client. The choice decides how many accounts can sign in.

| Route            | Setup              | Who can sign in                                                           | Pick it when                                           |
| ---------------- | ------------------ | ------------------------------------------------------------------------- | ------------------------------------------------------ |
| Single account   | One page, 3 steps  | Only the Google account that made the client                              | There is one mailbox and it will stay that way         |
| Several accounts | Six pages, 7 steps | Every address listed as a test user, including work and personal together | There are two or more mailboxes, or there may be later |

A single-account client cannot be widened afterwards. A second account that tries it gets Google's "Access blocked" page with `Error 403: client_user_mismatch` and "This client is restricted to personal use only". The fix is a new client on the several-accounts route, not a setting on the old one.

In Olympian the choice is the tick-box **"More than one account will sign in"** in the one-time setup, under Settings → Connections. Unticked shows the single-account steps; ticked shows the several-accounts steps. Each step links to the right Google page and shows what to paste.

## Single account

1. In Olympian, open Settings → Connections and pick **gmail** from the suggestions. Leave "More than one account will sign in" unticked.
2. Open the setup page from step 1 of the list. It is Google's "Personal mode onboarding" page. Choose or make a project, give the client any name, and add the redirect address `http://localhost:8976/callback`.
3. Leave "Use this client for an AI-powered agent" ticked, and continue.
4. Copy the Client ID and Client secret into Olympian, then connect and sign in.

Google's personal page enables the APIs and sets up consent by itself, which is why this route is short.

## Several accounts

Do every step in the same Google Cloud project. Olympian's list links to each page.

1. **Make a project** at `console.cloud.google.com/projectcreate`, and keep it chosen at the top of the console for the steps below.
2. **Enable the Gmail API and the Gmail MCP API** (`gmail.googleapis.com` and `gmailmcp.googleapis.com`).
3. **Set up the consent screen** (Google Auth Platform → Branding): any app name, the person's address for support, and **External** as the audience. Internal only admits accounts of the organisation that owns the project, so it would shut out a personal address.
4. **Add test users** (Audience): every address that will sign in. An address that is not listed is refused.
5. **Add the scopes** (Data Access → Add or remove scopes → add by hand, then update and save):
   ```
   https://www.googleapis.com/auth/gmail.readonly
   https://www.googleapis.com/auth/gmail.compose
   ```
6. **Create the client** (Clients → Create client): type **Web application**, tick **"Use this client for an AI-powered agent"**, and add the redirect address `http://localhost:8976/callback`.
7. **Copy the Client ID and Client secret** into Olympian, connect, and sign in as the first account.

Then add each further account with **Add account** on the gmail card. Leave "This account needs a client of its own" unticked: a later account reuses the first account's client.

## At Google's sign-in

Both routes end at the same two Google screens.

- **"Google hasn't verified this app"** is expected on the several-accounts route, because the app is in testing and the person is its developer. Click **Continue**.
- **"Select what Olympian can access"** lists six Gmail permissions. Tick two and leave the rest:
  - **View your email messages and settings**: read access, which a digest needs.
  - **Manage drafts and send emails**: drafting and sending.

Do not use "Select all". The first box grants permanent deletion of all mail, which Olympian does not need. If a later action such as labelling or archiving fails with a permissions error, sign in again and add "Read, compose, and send emails from your Gmail account".

The sign-in ends on a page that says "Signed in". On another device than the server, Olympian's sign-in panel asks for the address of that page to be pasted back, since the browser cannot reach the server's `localhost`.

## After connecting

Each account has three settings on its row, and a new account starts restricted.

| Setting                           | Starts as                     | What it does                                                                                             |
| --------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------- |
| Used in                           | Nowhere, for an added account | Which projects, or everywhere, may use this mailbox. A chat or task outside them is refused its tools    |
| Ask me before it changes anything | On                            | The person approves each action that sends, edits or deletes                                             |
| Read without asking               | Off                           | Answers Google's own confirmation before a read. A scheduled task cannot read unattended while it is off |

For a scheduled digest, the account must be used in the task's project (or everywhere) and have "Read without asking" on. To keep mailboxes apart, give each account its own project instead of "Everywhere".

Signing in again, for instance after making a new client, creates the account afresh: set these three again.

Adding, switching or removing an account restarts the assistant, which takes a few seconds. Olympian refuses the change while a reply is being written.

## When something goes wrong

| What the person sees                                                   | Cause                                                                 | What to do                                                                                                                                       |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Error 403: client_user_mismatch`, "restricted to personal use only"   | A single-account client, and a different account is signing in        | Make a several-accounts client, disconnect Gmail, reconnect with the new ID and secret                                                           |
| "Access blocked" naming the app as not verified, with no Continue link | The address is not a test user                                        | Add it under Audience → Test users                                                                                                               |
| An "invalid token" error after a sign-in that seemed to work           | The client was made without "Use this client for an AI-powered agent" | Make a new client with it ticked; Google's guide says an existing one may not be changeable                                                      |
| A redirect or `redirect_uri_mismatch` error                            | The redirect address on the client is not exactly the one above       | Correct it on the client. It must be `localhost`, not an IP address, and port 8976                                                               |
| The assistant says a mailbox "isn't reachable"                         | The account is not connected, or is not used in that chat's project   | Add the account, or change its "Used in"                                                                                                         |
| A scheduled task stops without reading                                 | "Read without asking" is off for the account                          | Switch it on                                                                                                                                     |
| Sign-ins stop working about a week after setup                         | The app is in testing, where Google may expire sign-ins               | Publish the app under Audience. This is the commonly reported fix; Google's guide does not state it                                              |
| A work address is refused by the organisation                          | The Workspace admin blocks outside apps                               | Nothing in Olympian can change this. A client made inside that organisation, added with "This account needs a client of its own", may be allowed |

## For agents working on this

- **The steps live in one place.** `GMAIL_CLIENT` and `GOOGLE_CALENDAR_CLIENT` in `api/src/connections/connections.model.ts` hold both lists (`singleAccount`, `severalAccounts`). The app only draws them (`ClientSetupSteps`, `OwnClientFields`). Change the steps there, and keep this document in step.
- **The redirect address is fixed.** `SIGN_IN_REDIRECT_PORT = 8976`, because Google matches the address exactly. It uses `localhost` because Google refuses an IP address for a web client.
- **A second account reuses the first one's client** (`sharedClient` in `connections.utility.ts`) unless the form sends one of its own. The own-client tick-box exists for a single-account client, or for an organisation that needs its own.
- **Connection names.** The first account is `gmail`; an added one is `gmail-<account name>`, such as `gmail-business`. The assistant's tools are prefixed with that name.
- **What is asked for at sign-in is Google's list, not ours.** The six permissions on the consent screen come from what Google's server says its tools need. The Data Access scopes in step 5 are the two Google's guide names; the person narrows the rest by ticking only two boxes.
- **Never tick, approve or answer for the person.** The sign-in, the consent boxes, "Read without asking" and every approval are theirs. Guide them; do not change those settings through the API on their behalf.
- **Do not test against a real mailbox by typing into the settings page.** The account name field saves on leaving it. A browser test that typed into it renamed a live account.
- **Calendar is untested.** Its several-accounts list uses the APIs and four scopes from Google's Calendar guide, but no Calendar sign-in has been tried. A client made for Gmail needs the Calendar APIs and scopes added to the same project before Calendar will work.
- **What was verified, 6 to 7 December 2026:** one several-accounts client signed in a personal `gmail.com` address and a Google Workspace address on another domain, each ticking the two permissions above. The weekly expiry in testing has not been observed either way yet.

## Sources

- Google: [Configure the Gmail MCP server](https://developers.google.com/workspace/gmail/api/guides/configure-mcp-server)
- Google: [Configure the Google Workspace MCP servers](https://developers.google.com/workspace/guides/configure-mcp-servers), which says to use the manual setup "if multiple users will sign in with your OAuth client"
- Google: [Configure the Calendar MCP server](https://developers.google.com/workspace/calendar/api/guides/configure-mcp-server)
