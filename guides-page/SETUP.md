# The Vault: setup

The whole page is one file, `index.html`. Everything you edit is in the **SETTINGS** block near the bottom (look for `CONFIG` and `GUIDES`).

## 1. Kit (the newsletter)

1. Sign up at kit.com.
2. **Grow → Landing Pages & Forms → Create → Form → Inline.** Name it "The Vault". Its number is in the URL (`.../forms/1234567/edit`). Put it in `kitFormId`.
3. **Settings → Developer → API key.** Copy the public v3 **API Key** (not the API Secret). Put it in `kitApiKey`. The public key can only add subscribers, so it's safe in a web page.
4. Optional, per guide: **Subscribers → Tags → Create tag** (e.g. `guide-soul`). Open the tag and copy the number in its URL into that guide's `tagId`. You'll see which reels bring in subscribers.
5. Turn **double opt-in off** for this form (Form → Settings → Incentive). People already get the guide on the page, and a confirm step loses about 20–30% of signups.

Until `kitApiKey` and `kitFormId` are filled in, the page runs in demo mode: it unlocks but saves no emails.

## 2. Adding a guide (every new reel)

Add one line at the top of `GUIDES`:

```js
{ keyword:"lighting", title:"AI lighting setups", category:"Images", url:"LINK TO THE GUIDE", image:"LINK TO A COVER IMAGE", date:"2026-12-10", tagId:"" },
```

- `keyword` is the same word as the ManyChat comment keyword, lowercase.
- `url` is where the guide lives (Drive, Notion, PDF). It must be viewable by anyone with the link.
- `image` is a 4:5 cover; a carousel cover works well.
- Guides from the last 14 days get a "New" badge automatically.

## 3. Hosting (free)

Recommended: Vercel or Netlify. Drag the `guides-page` folder onto netlify.com/drop, or deploy to Vercel. Then connect a subdomain such as `vault.droppablestudio.com` in your domain's DNS. Every time you add a guide, re-upload the folder.

## 4. ManyChat last message

> Here's your guide 👇
> 🔓 [Get the guide] → `https://vault.droppablestudio.com/?g=KEYWORD`
> 📚 [All my free guides] → `https://vault.droppablestudio.com`

Replace `KEYWORD` with that automation's keyword. People who have already unlocked once go straight in, with no form.

## 5. Anti-spam (do before the first email)

In Kit: **Settings → Email → Sending domain**. Add `mail.droppablestudio.com`, copy the DNS records Kit shows (SPF/DKIM) into your domain provider, and add a DMARC record:
`_dmarc` TXT → `v=DMARC1; p=none; rua=mailto:YOUR-EMAIL`
Then set the sender to `lorenzo@droppablestudio.com`.

## 6. Before going live

- [ ] Replace the demo guides with your real ones
- [ ] Fill in `privacyUrl` (a privacy policy page; Iubenda generates one)
- [ ] Do a test signup with your own email and check it appears in Kit
- [ ] Write the welcome email and turn it on (Automations → Visual automation: "subscribes to form The Vault")

**Note:** the gate stops casual visitors. Anyone determined could still find the guide links in the page's code. For free lead magnets that's the normal trade-off.
